'use client';

import * as React from 'react';
import { MapPin, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { importLibrary } from '@googlemaps/js-api-loader';
import { cn } from '@/lib/utils';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';
import { Spinner } from '@/components/ui/spinner';
import { initGoogleMapsOptions, LocationCoords } from './google-map';

interface PlacePrediction {
  place_id: string;
  description: string;
  structured_formatting: {
    main_text: string;
    secondary_text: string;
  };
}

interface LocationInputProps {
  value?: string;
  onChange?: (value: string, placeId?: string, coords?: LocationCoords) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  /**
   * Styles the field itself rather than the wrapper `className` targets.
   * The onboarding sheet runs its own field sizing, so it needs a way in.
   */
  inputClassName?: string;
  /**
   * `flow` is the onboarding sheet's look: a search icon in the field and the
   * suggestions as a card of their own below it, each with a pin tile, in the
   * `--kt-*` palette. `default` is the app's: the list flush under the field.
   */
  variant?: 'default' | 'flow';
}

export function LocationInput({
  value,
  onChange,
  placeholder,
  disabled = false,
  className,
  inputClassName,
  variant = 'default',
}: LocationInputProps) {
  const flow = variant === 'flow';
  const t = useTranslations('common.locationInput');
  const [inputValue, setInputValue] = React.useState(value || '');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [predictions, setPredictions] = React.useState<PlacePrediction[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isInitialized, setIsInitialized] = React.useState(false);
  const [hasSearched, setHasSearched] = React.useState(false);
  const [isOpen, setIsOpen] = React.useState(false);

  const autocompleteService =
    React.useRef<google.maps.places.AutocompleteService | null>(null);
  const placesService = React.useRef<google.maps.places.PlacesService | null>(null);
  const placesServiceDivRef = React.useRef<HTMLDivElement | null>(null);

  // Initialize Google Maps
  React.useEffect(() => {
    const initGoogleMaps = async () => {
      try {
        initGoogleMapsOptions();

        const placesLib = await importLibrary('places');

        autocompleteService.current = new placesLib.AutocompleteService();

        if (!placesServiceDivRef.current) {
          placesServiceDivRef.current = document.createElement('div');
        }
        placesService.current = new placesLib.PlacesService(
          placesServiceDivRef.current,
        );

        setIsInitialized(true);
      } catch (error) {
        console.error('Error loading Google Maps:', error);
      }
    };

    initGoogleMaps();
  }, []);

  // Sync external value changes
  React.useEffect(() => {
    if (value !== undefined) {
      setInputValue(value);
    }
  }, [value]);

  const fetchPredictions = React.useCallback(async (input: string) => {
    if (!input.trim() || !autocompleteService.current) {
      setPredictions([]);
      setIsLoading(false);
      setHasSearched(false);
      return;
    }

    setIsLoading(true);
    setHasSearched(true);
    try {
      const response = await new Promise<PlacePrediction[]>((resolve) => {
        autocompleteService.current!.getPlacePredictions(
          {
            input,
            types: ['establishment', 'geocode'],
          },
          (predictions, status) => {
            if (
              status === google.maps.places.PlacesServiceStatus.OK &&
              predictions
            ) {
              resolve(predictions as unknown as PlacePrediction[]);
            } else {
              resolve([]);
            }
          },
        );
      });
      setPredictions(response);
    } catch (error) {
      console.error('Error fetching predictions:', error);
      setPredictions([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Debounce search based on searchQuery
  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery && isInitialized) {
        fetchPredictions(searchQuery);
      } else {
        setPredictions([]);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, fetchPredictions, isInitialized]);

  const hasNoResults = hasSearched && !isLoading && predictions.length === 0;
  const showCommandList = isOpen && (hasNoResults || predictions.length > 0);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);
    setSearchQuery(newValue);
    setIsOpen(true);
    onChange?.(newValue);
  };

  const handleSelectPrediction = async (prediction: PlacePrediction) => {
    const displayName = prediction.structured_formatting.main_text;
    setInputValue(displayName);
    setSearchQuery('');
    setPredictions([]);
    setHasSearched(false);
    setIsOpen(false);

    if (placesService.current) {
      try {
        const placeDetails =
          await new Promise<google.maps.places.PlaceResult | null>(
            (resolve) => {
              placesService.current!.getDetails(
                {
                  placeId: prediction.place_id,
                  fields: ['geometry'],
                },
                (result, status) => {
                  if (
                    status === google.maps.places.PlacesServiceStatus.OK &&
                    result
                  ) {
                    resolve(result);
                  } else {
                    resolve(null);
                  }
                },
              );
            },
          );

        if (placeDetails?.geometry?.location) {
          const coords = {
            lat: placeDetails.geometry.location.lat(),
            lng: placeDetails.geometry.location.lng(),
          };
          onChange?.(displayName, prediction.place_id, coords);
        } else {
          onChange?.(displayName, prediction.place_id);
        }
      } catch (error) {
        console.error('Error getting place details:', error);
        onChange?.(displayName, prediction.place_id);
      }
    } else {
      onChange?.(displayName, prediction.place_id);
    }
  };

  return (
    <Command
      className={cn('h-fit overflow-visible', className)}
      shouldFilter={false}
      loop
    >
      <Popover open={showCommandList}>
        <PopoverAnchor asChild>
          <InputGroup
            className={cn(
              '!border-input !bg-popover !ring-0',
              inputClassName,
              // Last, so a caller restyling the radius cannot round the corner
              // the open suggestion list is meant to sit flush against. The
              // flow card floats apart from the field, so it keeps its corners.
              showCommandList && !flow && 'rounded-b-none',
            )}
          >
            <InputGroupAddon>{flow ? <Search /> : <MapPin />}</InputGroupAddon>
            <InputGroupInput
              placeholder={placeholder ?? t('placeholder')}
              value={inputValue}
              onChange={handleInputChange}
              onFocus={() => {
                if (predictions.length > 0 || hasNoResults) {
                  setIsOpen(true);
                }
              }}
              disabled={disabled || !isInitialized}
            />
            {(isLoading || !isInitialized) && (
              <InputGroupAddon align="inline-end">
                <Spinner />
              </InputGroupAddon>
            )}
          </InputGroup>
        </PopoverAnchor>
        <PopoverContent
          align="start"
          sideOffset={flow ? 8 : 0}
          onOpenAutoFocus={(e) => e.preventDefault()}
          onInteractOutside={() => setIsOpen(false)}
          // The list portals out of the sheet, so it carries the flow palette
          // itself.
          data-kt-flow={flow ? '' : undefined}
          className={cn(
            'p-0',
            flow
              ? 'overflow-hidden rounded-2xl border-[var(--kt-border)] bg-[var(--kt-card)] font-heebo text-[var(--kt-ink)] shadow-[var(--kt-card-shadow)]'
              : 'rounded-t-none border-t-0',
          )}
          style={{ width: 'var(--radix-popover-trigger-width)' }}
        >
          <CommandList>
            {hasNoResults && (
              <CommandEmpty>
                <span className={cn(flow && 'text-[var(--kt-ink-faint)]')}>{t('noResults')}</span>
              </CommandEmpty>
            )}
            {predictions.length > 0 && (
              <CommandGroup className={cn(flow && 'p-0')}>
                {predictions.map((prediction) => (
                  <CommandItem
                    key={prediction.place_id}
                    value={prediction.place_id}
                    onSelect={() => handleSelectPrediction(prediction)}
                    className={cn(
                      flow &&
                        'gap-3 rounded-none border-t border-[var(--kt-border)] px-3.5 py-2.5 first:border-t-0 data-[selected=true]:bg-[var(--kt-brand-soft)] data-[selected=true]:text-[var(--kt-ink)]',
                    )}
                  >
                    {flow ? (
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--kt-icon-soft)]">
                        {/* Its own colour class, or the item's muted icon rule wins. */}
                        <MapPin className="text-[var(--kt-brand-text)]" />
                      </span>
                    ) : (
                      <MapPin />
                    )}
                    <div className="flex min-w-0 flex-col items-start text-start">
                      <span className={cn('font-medium', flow && 'font-semibold')}>
                        {prediction.structured_formatting.main_text}
                      </span>
                      <span
                        className={cn(
                          'text-xs',
                          flow ? 'text-[var(--kt-ink-faint)]' : 'text-muted-foreground',
                        )}
                      >
                        {prediction.structured_formatting.secondary_text}
                      </span>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </PopoverContent>
      </Popover>
    </Command>
  );
}

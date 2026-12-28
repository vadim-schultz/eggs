import KeyValueRow from "@/components/ui/KeyValueRow";
import LocationPicker from "@/features/location/components/LocationPicker";
import type { ConfirmedPin } from "@/features/location/types/place";
import { t } from "@/i18n/t";

export interface BuyerSearchRowsProps {
  locationQuery: string;
  onLocationQueryChange: (query: string) => void;
  manualCenter: ConfirmedPin | null;
  onConfirmLocation: (pin: ConfirmedPin) => void;
  onRequestGeolocation: () => void;
}

export default function BuyerSearchRows({
  locationQuery,
  onLocationQueryChange,
  manualCenter,
  onConfirmLocation,
  onRequestGeolocation,
}: BuyerSearchRowsProps) {
  return (
    <>
      <KeyValueRow label={t("post.location.shortLabel")}>
        <LocationPicker
          query={locationQuery}
          onQueryChange={onLocationQueryChange}
          confirmed={manualCenter}
          onConfirm={onConfirmLocation}
          onRequestGeolocation={onRequestGeolocation}
          embedInRow
        />
      </KeyValueRow>
    </>
  );
}

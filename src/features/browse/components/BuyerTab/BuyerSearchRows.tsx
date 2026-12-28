import KeyValueRow from "@/components/ui/KeyValueRow";
import CurrentPlace from "@/features/location/components/CurrentPlace";
import type { PlaceLookup } from "@/features/location/types/placeLookup";
import { t } from "@/i18n/t";

export interface BuyerSearchRowsProps {
  lookup: PlaceLookup;
  onDerive: () => void;
}

export default function BuyerSearchRows({
  lookup,
  onDerive,
}: BuyerSearchRowsProps) {
  return (
    <KeyValueRow label={t("post.location.shortLabel")}>
      <CurrentPlace lookup={lookup} onDerive={onDerive} />
    </KeyValueRow>
  );
}

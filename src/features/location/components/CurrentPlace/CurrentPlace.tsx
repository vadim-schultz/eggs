import { Flex, IconButton, Text } from "@chakra-ui/react";
import { TbCurrentLocation } from "react-icons/tb";

import type { PlaceLookup } from "@/features/location/types/placeLookup";
import { t } from "@/i18n/t";

export interface CurrentPlaceProps {
  lookup: PlaceLookup;
  onDerive: () => void;
}

/** Target icon that derives the device place, with the resulting name beside it. */
export default function CurrentPlace({ lookup, onDerive }: CurrentPlaceProps) {
  return (
    <Flex gap="2" align="center" w="full">
      <IconButton
        aria-label={t("location.geolocate")}
        variant="outline"
        size="sm"
        flexShrink={0}
        onClick={onDerive}
      >
        <TbCurrentLocation />
      </IconButton>
      <PlaceName lookup={lookup} />
    </Flex>
  );
}

/** Show the resolved name, the failure text, or nothing while idle or loading. */
function PlaceName({ lookup }: { lookup: PlaceLookup }) {
  if (lookup.status === "named") {
    return <Text>{lookup.name}</Text>;
  }
  if (lookup.status === "failed") {
    return <Text color="fg.muted">{t("location.unavailable")}</Text>;
  }
  return null;
}

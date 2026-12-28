import { Flex, IconButton, Text } from "@chakra-ui/react";
import type { ReactNode } from "react";
import { TbCurrentLocation } from "react-icons/tb";

import type { PlaceLookup } from "@/features/location/types/placeLookup";
import { t } from "@/i18n/t";

export interface CurrentPlaceProps {
  lookup: PlaceLookup;
  onDerive: () => void;
}

type PlaceView = (lookup: PlaceLookup) => ReactNode;

/** Idle and loading show nothing beside the icon. */
function renderNothing(): ReactNode {
  return null;
}

/** A named lookup shows the municipality name. */
function renderNamed(lookup: PlaceLookup): ReactNode {
  return lookup.status === "named" ? <Text>{lookup.name}</Text> : null;
}

/** A failed lookup shows the failure text. */
function renderFailed(): ReactNode {
  return <Text color="fg.muted">{t("location.unavailable")}</Text>;
}

/** One view per lookup status. The status selects the view. */
const PLACE_VIEWS: Record<PlaceLookup["status"], PlaceView> = {
  idle: renderNothing,
  loading: renderNothing,
  named: renderNamed,
  failed: renderFailed,
};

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
      {PLACE_VIEWS[lookup.status](lookup)}
    </Flex>
  );
}

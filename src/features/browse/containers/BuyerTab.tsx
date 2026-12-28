import { useEffect, useState } from "react";
import { Stack } from "@chakra-ui/react";

import { useAppDialog } from "@/features/shell/context/appDialog";
import { usePublishBackgroundMap } from "@/features/shell/context/backgroundMap";
import AuthButton from "@/features/auth/components/AuthButton";
import { useSession } from "@/features/auth/hooks/useSession";
import {
  BuyerReservations,
  BuyerSearchRows,
} from "@/features/browse/components/BuyerTab";
import { useGeolocation } from "@/features/location/hooks/useGeolocation";
import { useCurrentPlace } from "@/features/location/hooks/useCurrentPlace";
import { useListingsNear } from "@/features/browse/hooks/useListingsNear";
import { BUYER_RADIUS_M, DEFAULT_MAP_CENTER } from "@/lib/geo/constants";

export default function BuyerTab() {
  const {
    center: geoCenter,
    geoGranted,
    requestLocation,
  } = useGeolocation(DEFAULT_MAP_CENTER);
  const lookup = useCurrentPlace(geoGranted ? geoCenter : null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { session } = useSession();
  const { open, openDetailDialog, openHereDialog } = useAppDialog();

  useEffect(() => {
    if (open === null) {
      setSelectedId(null);
    }
  }, [open]);

  const { listings } = useListingsNear(geoCenter, BUYER_RADIUS_M);

  function selectListing(id: string) {
    setSelectedId(id);
    openDetailDialog(id);
  }

  usePublishBackgroundMap({
    center: geoCenter,
    listings,
    selectedId,
    onSelect: selectListing,
    fitGermany: !geoGranted,
    showUserMarker: geoGranted,
    radiusM: BUYER_RADIUS_M,
    onUserMarkerClick: openHereDialog,
  });

  return (
    <Stack gap="4">
      <AuthButton />
      <BuyerSearchRows lookup={lookup} onDerive={requestLocation} />
      {session && (
        <BuyerReservations
          buyerId={session.user.id}
          dialogOpen={open !== null}
        />
      )}
    </Stack>
  );
}

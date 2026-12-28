/** State of the device-position place lookup shown in the Ort row. */
export type PlaceLookup =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "named"; name: string }
  | { status: "failed" };

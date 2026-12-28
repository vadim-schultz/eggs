import { ChakraProvider, defaultSystem } from "@chakra-ui/react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import CurrentPlace from "./CurrentPlace";

function renderCurrentPlace(
  props: Parameters<typeof CurrentPlace>[0],
) {
  return render(
    <ChakraProvider value={defaultSystem}>
      <CurrentPlace {...props} />
    </ChakraProvider>,
  );
}

describe("CurrentPlace", () => {
  it("shows the name and calls onDerive from the icon", () => {
    const onDerive = vi.fn();

    renderCurrentPlace({
      lookup: { status: "named", name: "Uelzen" },
      onDerive,
    });

    expect(screen.getByText("Uelzen")).toBeVisible();
    fireEvent.click(
      screen.getByRole("button", { name: "Standort vom Browser" }),
    );
    expect(onDerive).toHaveBeenCalledTimes(1);
  });

  it("shows the failure text and no text input", () => {
    const { container } = renderCurrentPlace({
      lookup: { status: "failed" },
      onDerive: vi.fn(),
    });

    expect(screen.getByText("Ort nicht ermittelbar.")).toBeVisible();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(container.textContent).toBe("Ort nicht ermittelbar.");
  });
});

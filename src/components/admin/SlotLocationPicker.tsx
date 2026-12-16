"use client";

import { useState } from "react";
import Dropdown from "@/components/ui/Dropdown";

export default function SlotLocationPicker({
  initial,
  options,
}: {
  initial: string;
  options: { value: string; label: string }[];
}) {
  const [scope, setScope] = useState(initial);
  return (
    <Dropdown
      name="scope"
      value={scope}
      onChange={setScope}
      options={options}
      label="Test location"
      triggerClassName="ui-input w-full justify-between"
      menuClassName="w-full min-w-0!"
    />
  );
}

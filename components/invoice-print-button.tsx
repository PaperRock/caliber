"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function InvoicePrintButton() {
  return (
    <Button type="button" onClick={() => window.print()}>
      <Printer />
      Print / Save PDF
    </Button>
  );
}
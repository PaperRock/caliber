import { prisma } from "@/lib/prisma";

export async function getAgency() {
  const agency = await prisma.agency.findUnique({ where: { id: "default" } });
  return (
    agency ?? {
      id: "default",
      name: "Caliber",
      email: null,
      phone: null,
      address: null,
      taxId: null,
      terms: "Payment due within 30 days of the invoice date.",
    }
  );
}
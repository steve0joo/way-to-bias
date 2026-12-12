import data from "@/data/fares/pay-guide.json";
import type { PayGuide } from "@/types/contracts";

export function getPayGuide(): PayGuide {
  return data as PayGuide;
}

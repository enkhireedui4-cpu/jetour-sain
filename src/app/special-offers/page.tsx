import type { Metadata } from "next";
import { getAllPromotions } from "@/lib/cms";
import SpecialOffersClient from "./offers-client";

export const revalidate = 600;

export const metadata: Metadata = {
  title: "Тусгай санал",
  description:
    "JETOUR загваруудын үйлчлэх хугацаатай тусгай санал, зээлийн хөнгөлөлттэй нөхцөл, урамшуулал. X70 Plus, X50, X1, T1 — SAIN MOTORS-ийн албан ёсны саналууд.",
  alternates: { canonical: "/special-offers" },
};

export default async function SpecialOffersPage() {
  const offers = await getAllPromotions();
  return <SpecialOffersClient offers={offers} />;
}

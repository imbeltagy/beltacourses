"use client";

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useTranslations } from "next-intl";
import { centsToInput } from "../../../../utils/price";
import { buildPriceSchema, type PriceInputs } from "./price-schema";

export function usePriceForm(priceCents: number | null) {
  const t = useTranslations("validation");

  return useForm<PriceInputs>({
    resolver: yupResolver(buildPriceSchema(t)),
    defaultValues: { price: centsToInput(priceCents) },
  });
}

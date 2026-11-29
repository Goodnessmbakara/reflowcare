import { redirect } from "next/navigation";

export default async function CountryRedirect({
  params,
}: {
  params: Promise<{ iso3: string }>;
}) {
  const { iso3 } = await params;
  redirect(`/app/radar?iso3=${encodeURIComponent(iso3)}`);
}

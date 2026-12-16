import { notFound } from "next/navigation";
import { ItemCard } from "@/components/rent/ItemCard";
import { MiniAppHeader } from "@/components/ui/MiniAppHeader";
import { categories, getCategory, itemsByCategory } from "@/data/catalog";

export function generateStaticParams() {
  return categories.map((c) => ({ slug: c.slug }));
}

export default async function CategoryPage({ params }: PageProps<"/c/[slug]">) {
  const { slug } = await params;
  const category = getCategory(slug);
  if (!category) notFound();

  const list = itemsByCategory(category.slug);

  return (
    <>
      <MiniAppHeader title={category.name} backHref="/" />
      <main className="p-4">
        <p className="mb-4 text-sm text-gray-600">{category.description}</p>
        <div className="grid grid-cols-2 gap-3">
          {list.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      </main>
    </>
  );
}

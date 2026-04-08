import { useMemo, useState } from "react";
import { ChevronRight, LayoutGrid, Square } from "lucide-react";
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { trustedBrandsData } from "../data/storeData";
import {
  buildProductTypeNavigation,
  findBrandByName,
  findProductByTitle,
  getBrandLandingData,
  slugify,
} from "../data/appCore";

function resolveBrandFromCollection(brands, { brandSlug, brandName, searchBrand }) {
  const normalizedBrandName = (brandName || "").trim().toLowerCase();
  const normalizedSearchBrand = (searchBrand || "").trim().toLowerCase();

  return (
    brands.find((brand) => brand.slug === brandSlug) ||
    brands.find((brand) => brand.label.toLowerCase() === normalizedBrandName) ||
    brands.find(
      (brand) =>
        brand.slug === normalizedSearchBrand ||
        brand.label.toLowerCase() === normalizedSearchBrand
    ) ||
    brands[0] ||
    null
  );
}

export default function BrandLandingPage() {
  const { brandSlug } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewState, setViewState] = useState({
    brandKey: "",
    activeIndex: 0,
    showAllCategories: !brandSlug,
  });

  const brandNameFromState = location.state?.brandName || "";
  const selectedBrandFromSearch = searchParams.get("brand") || "";
  const allBrands = useMemo(() => getBrandLandingData(), []);

  const selectedBrand = useMemo(
    () =>
      resolveBrandFromCollection(allBrands, {
        brandSlug,
        brandName: brandNameFromState,
        searchBrand: selectedBrandFromSearch,
      }),
    [allBrands, brandNameFromState, brandSlug, selectedBrandFromSearch]
  );

  const isAllBrandsView = !brandSlug;
  const rawBrandData = selectedBrand ? trustedBrandsData[selectedBrand.label] || {} : {};
  const categories = selectedBrand?.groups || [];
  const currentViewState =
    selectedBrand && viewState.brandKey === selectedBrand.key
      ? viewState
      : {
          brandKey: selectedBrand?.key || "",
          activeIndex: 0,
          showAllCategories: !brandSlug,
        };
  const activeCategory = currentViewState.showAllCategories
    ? null
    : categories[currentViewState.activeIndex] || null;
  const visibleCategories = currentViewState.showAllCategories
    ? categories
    : activeCategory
      ? [activeCategory]
      : [];

  const visibleSubCategories = visibleCategories.flatMap((category) =>
    (category.items || []).map((item) => ({
      ...item,
      groupTitle: category.title,
    }))
  );

  const relatedCards = useMemo(() => {
    if (!selectedBrand) return [];

    return (rawBrandData.cards || []).map((card) => {
      const matchedProduct = findProductByTitle(card.category, card.productTitle);
      const matchedBrand = matchedProduct
        ? findBrandByName(matchedProduct, card.brandName || selectedBrand.label)
        : null;

      return {
        ...card,
        product: matchedProduct,
        brand: matchedBrand,
      };
    });
  }, [rawBrandData.cards, selectedBrand]);

  const handleSelectBrand = (brand) => {
    if (!brand) return;

    setViewState({
      brandKey: brand.key,
      activeIndex: 0,
      showAllCategories: true,
    });

    if (brandSlug) {
      navigate(`/brands/${brand.slug}`, {
        state: {
          brandName: brand.label,
        },
      });
      return;
    }

    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("brand", brand.slug);
    setSearchParams(nextParams, { replace: true });
  };

  const handleViewAll = () => {
    setViewState((current) => ({
      brandKey: selectedBrand?.key || current.brandKey,
      activeIndex: 0,
      showAllCategories: true,
    }));

    if (!selectedBrand) return;

    if (brandSlug) {
      navigate(`/brands?brand=${encodeURIComponent(selectedBrand.slug)}`, {
        state: {
          brandName: selectedBrand.label,
          source: "brand-landing-view-all",
        },
      });
      return;
    }

    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("brand", selectedBrand.slug);
    setSearchParams(nextParams, { replace: true });
  };

  const handleCategorySelect = (index) => {
    setViewState({
      brandKey: selectedBrand?.key || "",
      activeIndex: index,
      showAllCategories: false,
    });
  };

  const handleSubCategoryRedirect = (item) => {
    const categorySlug = slugify(item.category);
    const productSlug = slugify(item.product?.title || item.title);

    navigate(`/category/${categorySlug}/product/${productSlug}`, {
      state: {
        selectedCategory: item.category,
        product: item.product,
        brand: item.brand,
        source: "brand-landing-page",
      },
    });
  };

  const handleRelatedProductRedirect = (card) => {
    if (card.product && card.brand) {
      navigate(
        `/category/${slugify(card.category)}/product/${slugify(card.product.title)}`,
        {
          state: {
            selectedCategory: card.category,
            product: card.product,
            brand: card.brand,
            source: "brand-related-products",
          },
        }
      );
      return;
    }

    const fallbackRoute = buildProductTypeNavigation(
      card.productTitle || card.name,
      card.category
    );

    navigate(fallbackRoute.href, {
      state: {
        ...fallbackRoute.state,
        source: "brand-related-products-fallback",
      },
    });
  };

  if (!selectedBrand) {
    return (
      <section className="min-h-screen bg-[#f8fafc] px-4 py-5 sm:px-6 lg:px-8 xl:px-10">
        <div className="mx-auto max-w-[1600px] rounded-[20px] border border-dashed border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
          <p className="text-[16px] font-semibold text-slate-800">
            No brands are available right now.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-screen bg-[#f8fafc] px-4 py-5 sm:px-6 lg:px-8 xl:px-10">
      <div className="mx-auto max-w-[1600px]">
        {/* {isAllBrandsView ? (
          <div className="mb-6 rounded-[20px] border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Brand Directory
                </p>
                <h1 className="mt-1 text-[22px] font-bold text-slate-900 sm:text-[28px]">
                  Browse all trusted brands
                </h1>
              </div>
              <p className="text-[14px] text-slate-500">
                {allBrands.length} brands available
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
              {allBrands.map((brand) => {
                const isActive = brand.key === selectedBrand.key;

                return (
                  <button
                    key={brand.key}
                    type="button"
                    onClick={() => handleSelectBrand(brand)}
                    className={`rounded-[16px] border px-4 py-4 text-left transition ${
                      isActive
                        ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                        : "border-slate-200 bg-white text-slate-900 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[12px] bg-slate-100">
                        {brand.image ? (
                          <img
                            src={brand.image}
                            alt={brand.label}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <LayoutGrid size={18} />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-semibold">
                          {brand.label}
                        </p>
                        <p
                          className={`text-[12px] ${
                            isActive ? "text-white/70" : "text-slate-500"
                          }`}
                        >
                          {brand.groups.length} categories
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null} */}

     <div className="w-full overflow-hidden rounded-[2px] border border-slate-200 bg-white shadow-sm">
  {rawBrandData?.banner ? (
    <img
      src={rawBrandData.banner}
      alt={selectedBrand.label}
      className="w-full h-auto object-cover"
    />
  ) : (
    <div className="flex h-[200px] w-full items-center justify-center bg-slate-100 text-slate-500">
      <LayoutGrid size={34} />
    </div>
  )}
</div>
<div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)]">
  <aside className="rounded-[2px] border border-slate-200 bg-white shadow-sm">
    <div className="border-b border-slate-200 px-4 py-4">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        Shop by Category
      </p>

      <h2 className="mt-1 text-[18px] font-bold text-slate-900">
        {selectedBrand.label}
      </h2>
    </div>

    <div className="divide-y divide-slate-100">
      {categories.length > 0 ? (
        categories.map((item, index) => {
          const isActive =
            !currentViewState.showAllCategories &&
            currentViewState.activeIndex === index;

          return (
            <button
              key={`${item.title}-${index}`}
              type="button"
              onClick={() => handleCategorySelect(index)}
              className={`flex w-full items-center justify-between px-4 py-3 text-left transition-all duration-200 ${
                isActive
                  ? "bg-[#234f90] text-white"
                  : "text-slate-700 hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center gap-3">
                <Square
                  size={16}
                  strokeWidth={2}
                  className={isActive ? "text-white" : "text-slate-400"}
                />

                <span className="text-[14px] font-medium leading-[1.3]">
                  {item.title}
                </span>
              </div>

              <span
                className={`text-[12px] ${
                  isActive ? "text-white/70" : "text-slate-400"
                }`}
              >
                {item.items?.length || 0}
              </span>
            </button>
          );
        })
      ) : (
        <div className="px-4 py-6 text-center text-[13px] text-slate-500">
          No categories available
        </div>
      )}
    </div>
  </aside>

  <div className="rounded-[2px] border border-slate-200 bg-white p-5 shadow-sm md:p-6 xl:p-7">
    <div className="flex flex-col gap-5 border-b border-slate-200 pb-5 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <div className="flex items-center gap-3">
          <img
            src={selectedBrand.logo}
            alt={selectedBrand.label}
            className="h-8 w-8 object-contain"
          />

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="truncate text-[24px] font-bold text-[#234f90] md:text-[28px]">
                {currentViewState.showAllCategories
                  ? selectedBrand.label
                  : activeCategory?.title || selectedBrand.label}
              </h1>

              <span className="inline-flex items-center rounded-full bg-[#234f90] px-4 py-2 text-[13px] font-semibold text-white">
                {currentViewState.showAllCategories
                  ? selectedBrand.label
                  : activeCategory?.title || selectedBrand.label}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="shrink-0 text-left sm:text-right">
        <button
          type="button"
          onClick={handleViewAll}
          className="inline-flex items-center justify-center rounded-full bg-[#234f90] px-5 py-2.5 text-[14px] font-semibold text-white transition hover:bg-[#1d437a]"
        >
          View All
        </button>

        <div className="mt-2 text-[14px] font-semibold text-slate-600">
          {visibleSubCategories.length} products
        </div>
      </div>
    </div>

    <div className="mt-6">
      {visibleSubCategories.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleSubCategories.map((item) => (
            <div
              key={`${item.key}-${item.category}`}
              className="rounded-[4px] border border-slate-200 bg-white p-5 transition-all duration-200 hover:shadow-md"
            >
              <h3 className="text-[16px] font-semibold leading-[1.4] text-slate-900">
                {item.title}
              </h3>

              <button
                type="button"
                onClick={() => handleSubCategoryRedirect(item)}
                className="mt-5 inline-flex items-center gap-2 text-[14px] font-semibold text-[#234f90] transition hover:gap-3"
              >
                View products
                <ChevronRight size={18} strokeWidth={2.2} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-[18px] border border-dashed border-slate-200 bg-slate-50 px-5 py-10 text-center">
          <p className="text-[15px] font-semibold text-slate-700">
            No subcategories available
          </p>
          <p className="mt-2 text-[14px] text-slate-500">
            Add matching products in your data to show them here.
          </p>
        </div>
      )}
    </div>
  </div>
</div>
      </div>
    </section>
  );
}

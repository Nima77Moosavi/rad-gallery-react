import React, { useState, useEffect, useContext } from "react";
import { useParams } from "react-router-dom";
import styles from "./ProductDetails.module.css";
import Header from "../../components/Header/Header";
import Bestsellers from "../../components/Bestsellers/Bestsellers";
import Footer from "../../components/Footer/Footer";
import MoonLoader from "react-spinners/MoonLoader";
import { FavoritesContext } from "../../context/FavoritesContext";
import axiosInstance from "../../utils/axiosInstance";
import { API_URL } from "../../config";
import ImageSlider from "./ImageSlider/ImageSlider";
import ProductTabs from "./ProductTabs/ProductTabs";
import ProductRating from "./ProductRating/ProductRating";
import PriceBox from "./PriceBox/PriceBox";
import IconsBox from "./IconsBox/IconsBox";
import ReviewForm from "./ReviewForm/ReviewForm";
import { getShippingOptionLabel } from "../../utils/shipping";

const SHORTENING_COST = 250000;

const ProductDetails = () => {
  const { slugAndId } = useParams();
  const id = slugAndId.substring(slugAndId.lastIndexOf("-") + 1);

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // User’s picks
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [selectedShortening, setSelectedShortening] = useState("");

  const [like, setLike] = useState(false);
  const [showAllReviews, setShowAllReviews] = useState(false);
  const [activeTab, setActiveTab] = useState("specs");
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);

  const { addFavorite, removeFavorite, isFavorite } =
    useContext(FavoritesContext);

  const formatPrice = (price) => new Intl.NumberFormat("fa-IR").format(price);

  // Once we have the product, pull its first variant
  const variant = product?.variants?.[0] || null;

  // Get all unique colors and sizes from all variants
  const allAttributes = product?.variants?.flatMap((v) => v.attributes) || [];
  const availableColors = [
    ...new Set(
      allAttributes.filter((a) => a.attribute === "رنگ").map((a) => a.value)
    ),
  ];
  const availableSizes = [
    ...new Set(
      allAttributes.filter((a) => a.attribute === "سایز").map((a) => a.value)
    ),
  ];

  const needsColor = availableColors.length > 0;
  const needsSize = availableSizes.length > 0;
  const isSelectionComplete =
    (!needsColor || Boolean(selectedColor)) &&
    (!needsSize || Boolean(selectedSize));

  const missingSelections = [];
  if (needsColor && !selectedColor) missingSelections.push("رنگ");
  if (needsSize && !selectedSize) missingSelections.push("سایز");
  const selectionHint = missingSelections.length
    ? `لطفا ${missingSelections.join(" و ")} را انتخاب کنید`
    : "این ترکیب رنگ و سایز موجود نیست";

  // قیمت پایه از اولین/کمترین واریانت نمایش داده می‌شود تا قبل از انتخاب هم قیمت دیده شود
  const variantPrices = (product?.variants || [])
    .map((item) => Number(item.price))
    .filter((price) => Number.isFinite(price));
  const fallbackPrice = Number(product?.price);
  const basePrice = variantPrices.length
    ? Math.min(...variantPrices)
    : Number.isFinite(fallbackPrice)
      ? fallbackPrice
      : null;
  const activePrice = selectedVariant
    ? Number(selectedVariant.price)
    : basePrice;
  const finalPrice =
    activePrice !== null && Number.isFinite(activePrice)
      ? activePrice + (selectedShortening ? SHORTENING_COST : 0)
      : null;

  // Find the variant matching selected color and size
  useEffect(() => {
    if (!isSelectionComplete || !product?.variants) {
      setSelectedVariant(null);
      return;
    }
    const match = product.variants.find((v) => {
      const colorMatch =
        !needsColor ||
        v.attributes.some(
          (a) => a.attribute === "رنگ" && a.value === selectedColor
        );
      const sizeMatch =
        !needsSize ||
        v.attributes.some(
          (a) => a.attribute === "سایز" && a.value === selectedSize
        );
      return colorMatch && sizeMatch;
    });
    setSelectedVariant(match || null);
  }, [
    selectedColor,
    selectedSize,
    product,
    isSelectionComplete,
    needsColor,
    needsSize,
  ]);

  // Sync “liked” state
  useEffect(() => {
    setLike(isFavorite(parseInt(id)));
  }, [id, isFavorite]);

  // Fetch product data
  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const res = await fetch(`${API_URL}api/store/products/${id}`);
        if (!res.ok) throw new Error("Network error");
        const data = await res.json();
        setProduct({
          ...data,
          // fallback to empty reviews if none
          reviews: data.reviews?.length ? data.reviews : [],
        });
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  // Add to cart with the single variant ID
  const handleAddToCart = async () => {
    if (!isSelectionComplete || !selectedVariant) {
      setError(
        isSelectionComplete
          ? "این ترکیب رنگ و سایز موجود نیست"
          : selectionHint
      );
      return;
    }
    try {
      const { data: cart } = await axiosInstance.get(
        `${API_URL}api/store/cart`
      );
      const items =
        cart.items
          ?.filter((i) => i.product_variant?.id)
          .map((i) => ({
            product_variant_id: i.product_variant.id,
            quantity: i.quantity,
          })) || [];

      const idx = items.findIndex(
        (i) => i.product_variant_id === selectedVariant.id
      );
      if (idx >= 0) {
        items[idx].quantity += 1;
      } else {
        items.push({ product_variant_id: selectedVariant.id, quantity: 1 });
      }

      await axiosInstance.patch(`${API_URL}api/store/cart/`, { items });
      setShowSuccessMessage(true);
      setTimeout(() => setShowSuccessMessage(false), 3000);
    } catch (err) {
      console.error(err);
      setError("خطا در اضافه کردن به سبد خرید");
    }
  };

  const likeHandler = () => {
    if (like) {
      removeFavorite(product.id);
    } else {
      addFavorite({
        id: product.id,
        title: product.title,
        url_title: product.url_title || "",
        image: product.images?.[0]?.image || "",
        price: variant?.price ?? "",
      });
    }
    setLike(!like);
  };

  if (loading) {
    return (
      <div className={styles.loaderContainer}>
        <MoonLoader color="#499c7f" />
      </div>
    );
  }

  if (error) {
    return <div className={styles.errorContainer}>خطا: {error}</div>;
  }

  return (
    <div className={styles.productPage}>
      <Header />

      {showSuccessMessage && (
        <div className={styles.successToast}>
          <div className={styles.toastContent}>
            <span>✓</span>
            <p>محصول مورد نظر به سبد خرید اضافه شد</p>
          </div>
        </div>
      )}

      <div className={styles.pageContent}>
        {product.images?.length > 0 && <ImageSlider images={product.images} />}

        <div className={styles.container}>
          <div className={styles.leftSidebar}>
            <PriceBox
              price={finalPrice !== null ? formatPrice(finalPrice) : "تماس بگیرید"}
              inventoryText={
                selectedVariant
                  ? selectedVariant.stock > 0
                    ? `تنها ${selectedVariant.stock} عدد در انبار باقی مانده`
                    : "ناموجود"
                  : selectionHint
              }
              sizes={availableSizes}
              colors={availableColors}
              selectedSize={selectedSize}
              selectedColor={selectedColor}
              onSizeChange={setSelectedSize}
              onColorChange={setSelectedColor}
              selectedShortening={selectedShortening}
              onShorteningChange={setSelectedShortening}
              shorteningCost={SHORTENING_COST}
              shippingLabel={getShippingOptionLabel(product.shipping_option)}
              onAddToCart={handleAddToCart}
              disabled={
                !isSelectionComplete ||
                !selectedVariant ||
                selectedVariant.stock < 1
              }
            />

            <IconsBox isLiked={like} onLikeClick={likeHandler} />
            
          </div>

          <ProductTabs
            product={product}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            showAllReviews={showAllReviews}
            setShowAllReviews={setShowAllReviews}
            duplicatedReviews={product.reviews}
          />
        </div>

        <Bestsellers />
        <ProductRating rating={product.average_rating || 4} />

            <ReviewForm
              productId={id}
              onSubmit={async (reviewData) => {
                console.log("Review submitted:", reviewData);
                // await axiosInstance.post(...);
              }}
            />
        <Footer />
      </div>
    </div>
  );
};

export default ProductDetails;

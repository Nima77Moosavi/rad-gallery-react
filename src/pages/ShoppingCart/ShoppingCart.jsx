import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../utils/axiosInstance";
import { API_URL } from "../../config";
import Header from "../../components/Header/Header";
import SidebarUserPanel from "../../components/SidebarUserPanel/SidebarUserPanel";
import styles from "./ShoppingCart.module.css";
import { MdDeleteOutline } from "react-icons/md";
import { FiPlus } from "react-icons/fi";
import { FiMinus } from "react-icons/fi";

const ShoppingCart = () => {
  const [cartData, setCartData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [removingId, setRemovingId] = useState(null);
  const navigate = useNavigate();

  const SHIPPING_COST = 80000; // هزینه ارسال 80,000 تومان

  useEffect(() => {
    const fetchCart = async () => {
      try {
        setLoading(true);
        const response = await axiosInstance.get(`${API_URL}api/store/cart`);
        setCartData(response.data);
        setLoading(false);
      } catch (err) {
        console.error(err);
        setError("Error loading cart");
        setLoading(false);
      }
    };
    fetchCart();
  }, []);

  const updateQuantity = async (itemId, newQuantity) => {
    if (!cartData) return;

    const updatedItems = cartData.items.map((item) => {
      return item.id === itemId
        ? { product_variant_id: item.product_variant.id, quantity: newQuantity }
        : {
            product_variant_id: item.product_variant.id,
            quantity: item.quantity,
          };
    });

    const updatedLocalItems = cartData.items.map((item) =>
      item.id === itemId ? { ...item, quantity: newQuantity } : item
    );
    setCartData({ ...cartData, items: updatedLocalItems });

    try {
      await axiosInstance.patch(`${API_URL}api/store/cart`, {
        items: updatedItems,
      });
    } catch (err) {
      console.error("Failed to update item quantity", err);
    }
  };

  const removeItem = async (itemId) => {
    if (!cartData || removingId) return;

    const previousCart = cartData;
    const updatedItems = cartData.items.filter((item) => item.id !== itemId);
    const payloadItems = updatedItems
      .filter((item) => item.product_variant?.id)
      .map((item) => ({
        product_variant_id: item.product_variant.id,
        quantity: item.quantity,
      }));

    setActionError("");
    setRemovingId(itemId);
    setCartData({ ...cartData, items: updatedItems });

    try {
      await axiosInstance.patch(`${API_URL}api/store/cart`, {
        items: payloadItems,
      });
    } catch (err) {
      console.error("Failed to remove item", err);
      setCartData(previousCart);
      setActionError("حذف محصول انجام نشد. لطفاً دوباره تلاش کنید.");
    } finally {
      setRemovingId(null);
    }
  };

  // تابع برای محاسبه جمع کل محصولات
  const calculateSubtotal = () => {
    if (!cartData?.items) return 0;
    return cartData.items.reduce(
      (total, item) => total + item.product_variant?.price * item.quantity,
      0
    );
  };

  // تابع برای محاسبه جمع کل نهایی (با هزینه ارسال)
  const calculateTotal = () => {
    return calculateSubtotal() + SHIPPING_COST;
  };

  // تابع برای محاسبه تعداد کل آیتم‌ها
  const calculateTotalItems = () => {
    if (!cartData?.items) return 0;
    return cartData.items.reduce((total, item) => total + item.quantity, 0);
  };

  // تابع برای ثبت سفارش
  const handleCheckout = async () => {
    navigate("/user-panel/checkout");
  };

  return (
    <div className={styles.cartContainer}>
      <div className={styles.cartMain}>
        <div className={styles.cartContent}>
          {loading && <p>در حال بارگذاری...</p>}
          {error && <p className={styles.error}>{error}</p>}
          {actionError && (
            <p className={styles.error} role="alert">
              {actionError}
            </p>
          )}
          {cartData && cartData.items && cartData.items.length > 0 ? (
            <div className={styles.cartLayout}>
              {/* بخش محصولات */}
              <div className={styles.itemsSection}>
                <h2 className={styles.cartTitle}>سبد خرید شما</h2>
                <div className={styles.itemsList}>
                  {cartData.items.map((item) => {
                    const imageUrl =
                      item.product_variant?.product?.images &&
                      item.product_variant.product.images.length > 0
                        ? item.product_variant.product.images[0].image
                        : "/placeholder.png";

                    return (
                      <div key={item.id} className={styles.cartItem}>
                        <div className={styles.itemImage}>
                          <img
                            src={imageUrl}
                            alt={
                              item.product_variant?.product?.title ||
                              "Product Image"
                            }
                          />
                        </div>
                        <div className={styles.itemDetails}>
                          <h3 className={styles.itemTitle}>
                            {item.product_variant?.product?.title ||
                              "Product Name"}
                          </h3>
                          <p className={styles.itemPrice}>
                            {item.product_variant?.price.toLocaleString()} تومان
                          </p>
                          <div className={styles.quantityControl}>
                            <div className={styles.quantityBox}>
                              <button
                                type="button"
                                className={`${styles.quantityButton} ${styles.plusButton}`}
                                onClick={() =>
                                  updateQuantity(item.id, item.quantity + 1)
                                }
                                aria-label="افزایش تعداد"
                              >
                                <FiPlus />
                              </button>

                              <span className={styles.quantityNumber}>
                                {item.quantity}
                              </span>

                              <button
                                type="button"
                                className={`${styles.quantityButton} ${styles.minusButton}`}
                                onClick={() =>
                                  updateQuantity(item.id, item.quantity - 1)
                                }
                                disabled={item.quantity <= 1}
                                aria-label="کاهش تعداد"
                              >
                                <FiMinus />
                              </button>
                            </div>

                            <button
                              type="button"
                              className={styles.deleteButton}
                              onClick={() => removeItem(item.id)}
                              disabled={removingId === item.id}
                              aria-label={`حذف ${
                                item.product_variant?.product?.title ||
                                "محصول"
                              } از سبد خرید`}
                            >
                              <MdDeleteOutline aria-hidden="true" />
                              {removingId === item.id
                                ? "در حال حذف..."
                                : "حذف"}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* بخش خلاصه سفارش - ثابت در سمت چپ */}
              <div className={styles.summarySection}>
                <div className={styles.summaryCard}>
                  <h3 className={styles.summaryTitle}>خلاصه سفارش</h3>
                  
                  <div className={styles.summaryRow}>
                    <span>تعداد کالاها:</span>
                    <span>{calculateTotalItems()} عدد</span>
                  </div>
                  
                  <div className={styles.summaryRow}>
                    <span>مبلغ کل:</span>
                    <span>{calculateSubtotal().toLocaleString()} تومان</span>
                  </div>
                  
                  <div className={styles.summaryRow}>
                    <span>هزینه ارسال:</span>
                    <span>{SHIPPING_COST.toLocaleString()} تومان</span>
                  </div>
                  
                  <div className={`${styles.summaryRow} ${styles.totalRow}`}>
                    <span>مبلغ قابل پرداخت:</span>
                    <span className={styles.finalPrice}>
                      {calculateTotal().toLocaleString()} تومان
                    </span>
                  </div>

                  <button
                    className={styles.checkoutButton}
                    onClick={handleCheckout}
                    disabled={loading}
                  >
                    {loading ? "در حال پردازش..." : "ثبت نهایی سفارش"}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            !loading && <p>سبد خرید شما خالی است.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ShoppingCart;
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowLeft,
  FiCalendar,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiClipboard,
  FiClock,
  FiGrid,
  FiMapPin,
  FiPhone,
  FiRefreshCw,
  FiShoppingBag,
  FiTrash2,
  FiTruck,
  FiUser,
  FiXCircle,
} from "react-icons/fi";
import axiosInstance from "../../utils/axiosInstance";
import styles from "./UserOrders.module.css";

const HIDDEN_ORDERS_KEY = "rad_gallery_hidden_orders";

const SHIPPING_STATUSES = [
  "shipped",
  "sent",
  "delivering",
  "out_for_delivery",
  "on_the_way",
];

const CANCELLED_STATUSES = ["cancelled", "canceled", "failed"];

const STATUS_META = {
  processing: {
    label: "در حال پردازش",
    tone: "processing",
    icon: FiClock,
  },
  shipped: {
    label: "در حال ارسال",
    tone: "shipping",
    icon: FiTruck,
  },
  sent: {
    label: "در حال ارسال",
    tone: "shipping",
    icon: FiTruck,
  },
  delivering: {
    label: "در حال ارسال",
    tone: "shipping",
    icon: FiTruck,
  },
  out_for_delivery: {
    label: "در حال ارسال",
    tone: "shipping",
    icon: FiTruck,
  },
  on_the_way: {
    label: "در حال ارسال",
    tone: "shipping",
    icon: FiTruck,
  },
  completed: {
    label: "تحویل شده",
    tone: "completed",
    icon: FiCheckCircle,
  },
  delivered: {
    label: "تحویل شده",
    tone: "completed",
    icon: FiCheckCircle,
  },
  cancelled: {
    label: "لغو شده",
    tone: "cancelled",
    icon: FiXCircle,
  },
  canceled: {
    label: "لغو شده",
    tone: "cancelled",
    icon: FiXCircle,
  },
  failed: {
    label: "لغو شده",
    tone: "cancelled",
    icon: FiXCircle,
  },
};

const ORDER_TABS = [
  {
    key: "all",
    label: "همه سفارشات",
    icon: FiGrid,
    statuses: null,
  },
  {
    key: "processing",
    label: "در حال پردازش",
    icon: FiClock,
    statuses: ["processing"],
  },
  {
    key: "shipping",
    label: "در حال ارسال",
    icon: FiTruck,
    statuses: SHIPPING_STATUSES,
  },
  {
    key: "delivered",
    label: "تحویل شده",
    icon: FiCheckCircle,
    statuses: ["completed", "delivered"],
  },
  {
    key: "cancelled",
    label: "لغو شده",
    icon: FiXCircle,
    statuses: CANCELLED_STATUSES,
  },
];

const PROGRESS_STEPS = [
  {
    key: "processing",
    label: "در حال پردازش",
    icon: FiClock,
  },
  {
    key: "shipping",
    label: "در حال ارسال",
    icon: FiTruck,
  },
  {
    key: "completed",
    label: "تحویل شده",
    icon: FiCheckCircle,
  },
];

const getStatusMeta = (status) =>
  STATUS_META[String(status || "").toLowerCase()] || {
    label: status || "نامشخص",
    tone: "default",
    icon: FiClock,
  };

const isCancelledStatus = (status) =>
  CANCELLED_STATUSES.includes(String(status || "").toLowerCase());

const getProgressIndex = (status) => {
  const normalized = String(status || "").toLowerCase();
  if (normalized === "pending" || normalized === "processing") return 0;
  if (SHIPPING_STATUSES.includes(normalized)) return 1;
  if (normalized === "completed" || normalized === "delivered") return 2;
  return -1;
};

const readHiddenOrderIds = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(HIDDEN_ORDERS_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
};

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const formatNumber = (value) => toNumber(value).toLocaleString("fa-IR");

const formatPrice = (value) => `${formatNumber(value)} تومان`;

const formatOrderDate = (value, includeTime = false) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  try {
    const options = {
      year: "numeric",
      month: "long",
      day: "numeric",
      ...(includeTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    };
    return new Intl.DateTimeFormat("fa-IR", options).format(date);
  } catch {
    return date.toLocaleDateString("fa-IR");
  }
};

const getProductImage = (item) =>
  item?.product_variant?.product?.images?.[0]?.image ||
  item?.product_variant?.product?.images?.[0]?.image_url ||
  "";

const getProductTitle = (item) =>
  item?.product_variant?.product?.title || "محصول راد گالری";

const getVariantAttributes = (item) => {
  const attributes = item?.product_variant?.attributes;
  if (!Array.isArray(attributes)) return "";
  return attributes
    .map((attribute) => attribute?.value)
    .filter(Boolean)
    .join("، ");
};

const getItemsSubtotal = (items) =>
  items.reduce(
    (sum, item) =>
      sum +
      toNumber(item.price ?? item.product_variant?.price ?? 0) *
        toNumber(item.quantity),
    0
  );

const getDisplayTotal = (order, items) =>
  order.total !== null && order.total !== undefined && order.total !== ""
    ? order.total
    : getItemsSubtotal(items);

const UserOrders = () => {
  const [orders, setOrders] = useState([]);
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [orderToDelete, setOrderToDelete] = useState(null);
  const [hiddenOrderIds, setHiddenOrderIds] = useState(readHiddenOrderIds);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const fetchOrders = async () => {
      setLoading(true);
      setError("");

      const [ordersResult, customerResult] = await Promise.allSettled([
        axiosInstance.get("/api/store/orders/"),
        axiosInstance.get("/api/store/customer/me/"),
      ]);

      if (!isMounted) return;

      if (ordersResult.status === "fulfilled") {
        const data = ordersResult.value.data;
        const list = Array.isArray(data) ? data : data?.results || [];
        setOrders(
          [...list].sort(
            (a, b) =>
              new Date(b.created_at || 0).getTime() -
              new Date(a.created_at || 0).getTime()
          )
        );
      } else {
        console.error("Failed to load orders:", ordersResult.reason);
        setError("خطا در دریافت سفارش‌ها. لطفاً دوباره تلاش کنید.");
      }

      if (customerResult.status === "fulfilled") {
        setCustomer(customerResult.value.data || null);
      }

      setLoading(false);
    };

    fetchOrders();

    return () => {
      isMounted = false;
    };
  }, [reloadKey]);

  const visibleOrders = useMemo(
    () =>
      orders.filter((order) => {
        const status = String(order.status || "").toLowerCase();

        // سفارش‌های ناتمام/در انتظار پرداخت در لیست سفارش‌ها نمایش داده نمی‌شوند
        if (status === "pending") return false;

        if (
          isCancelledStatus(status) &&
          hiddenOrderIds.includes(String(order.id))
        ) {
          return false;
        }

        return true;
      }),
    [hiddenOrderIds, orders]
  );

  const filteredOrders = useMemo(() => {
    const activeTabConfig =
      ORDER_TABS.find((tab) => tab.key === activeTab) || ORDER_TABS[0];

    if (!activeTabConfig.statuses) return visibleOrders;

    return visibleOrders.filter((order) =>
      activeTabConfig.statuses.includes(String(order.status || "").toLowerCase())
    );
  }, [activeTab, visibleOrders]);

  const selectedOrder = useMemo(
    () =>
      visibleOrders.find(
        (order) => String(order.id) === String(selectedOrderId)
      ) || null,
    [selectedOrderId, visibleOrders]
  );

  const handleTabClick = (tabKey) => {
    setActiveTab(tabKey);
    setSelectedOrderId(null);
  };

  const handleConfirmDelete = () => {
    if (!orderToDelete) return;

    const orderId = String(orderToDelete.id);
    setHiddenOrderIds((current) => {
      const next = Array.from(new Set([...current, orderId]));
      try {
        localStorage.setItem(HIDDEN_ORDERS_KEY, JSON.stringify(next));
      } catch {
        // If storage is unavailable, the order is still removed for this session.
      }
      return next;
    });

    if (String(selectedOrderId) === orderId) {
      setSelectedOrderId(null);
    }
    setOrderToDelete(null);
  };

  const renderOrderCard = (order) => {
    const items = Array.isArray(order.items) ? order.items : [];
    const statusMeta = getStatusMeta(order.status);
    const StatusIcon = statusMeta.icon;
    const totalQuantity = items.reduce(
      (sum, item) => sum + toNumber(item.quantity),
      0
    );
    const displayTotal = getDisplayTotal(order, items);
    const cancelled = isCancelledStatus(order.status);

    return (
      <article key={order.id} className={styles.orderCard}>
        <div className={styles.orderCardHeader}>
          <div className={styles.orderIdentity}>
            <span className={styles.orderCode}>
              شناسه سفارش: {formatNumber(order.id)}
            </span>
            <div className={styles.orderSubMeta}>
              <span className={styles.orderTracking}>
                کد پیگیری: {order.order_id || "—"}
              </span>
              <span className={styles.metaSeparator} aria-hidden="true">
                •
              </span>
              <span className={styles.orderDate}>
                <FiCalendar aria-hidden="true" />
                {formatOrderDate(order.created_at, true)}
              </span>
            </div>
          </div>

          <span
            className={`${styles.statusBadge} ${
              styles[`status_${statusMeta.tone}`] || ""
            }`}
          >
            <StatusIcon aria-hidden="true" />
            {statusMeta.label}
          </span>
        </div>

        <div className={styles.orderItems}>
          {items.length > 0 ? (
            items.map((item, index) => {
              const image = getProductImage(item);
              const title = getProductTitle(item);
              const attributes = getVariantAttributes(item);
              const itemPrice = item.price ?? item.product_variant?.price;

              return (
                <div
                  key={`${order.id}-${item.id || index}`}
                  className={styles.orderItem}
                >
                  <div className={styles.itemImage}>
                    {image ? (
                      <img src={image} alt={title} loading="lazy" />
                    ) : (
                      <FiShoppingBag aria-hidden="true" />
                    )}
                  </div>
                  <div className={styles.itemInfo}>
                    <h4 className={styles.itemTitle}>{title}</h4>
                    {attributes && (
                      <span className={styles.itemMeta}>{attributes}</span>
                    )}
                    <span className={styles.itemQuantity}>
                      تعداد: {formatNumber(item.quantity)} عدد
                    </span>
                  </div>
                  {itemPrice !== null && itemPrice !== undefined && (
                    <span className={styles.itemPrice}>
                      {formatPrice(itemPrice)}
                    </span>
                  )}
                </div>
              );
            })
          ) : (
            <p className={styles.noItemsText}>
              جزئیات اقلام این سفارش در دسترس نیست.
            </p>
          )}
        </div>

        <div className={styles.orderCardFooter}>
          <div className={styles.orderTotal}>
            <span>
              {totalQuantity > 0
                ? `${formatNumber(totalQuantity)} کالا`
                : "جمع سفارش"}
            </span>
            <strong>{formatPrice(displayTotal)}</strong>
          </div>

          <div className={styles.cardActions}>
            {cancelled && (
              <button
                type="button"
                className={styles.cardDeleteButton}
                onClick={() => setOrderToDelete(order)}
              >
                <FiTrash2 aria-hidden="true" />
                حذف سفارش
              </button>
            )}
            <button
              type="button"
              className={styles.detailsButton}
              onClick={() => setSelectedOrderId(order.id)}
            >
              مشاهده جزئیات
              <FiChevronLeft aria-hidden="true" />
            </button>
          </div>
        </div>
      </article>
    );
  };

  const renderOrderDetails = (order) => {
    const items = Array.isArray(order.items) ? order.items : [];
    const statusMeta = getStatusMeta(order.status);
    const StatusIcon = statusMeta.icon;
    const cancelled = isCancelledStatus(order.status);
    const progressIndex = getProgressIndex(order.status);
    const shippingPrice = toNumber(order.shipping_price);
    const discount = toNumber(order.discount);
    const displayTotal = getDisplayTotal(order, items);
    const address = order.shipping_address_detail;
    const fullAddress = address
      ? [address.state, address.city, address.address]
          .filter(Boolean)
          .join("، ")
      : "";
    const recipientName = customer
      ? [customer.first_name, customer.last_name].filter(Boolean).join(" ")
      : "";

    return (
      <div className={styles.detailsView}>
        <div className={styles.detailsHeader}>
          <div className={styles.detailsTitleRow}>
            <button
              type="button"
              className={styles.backButton}
              onClick={() => setSelectedOrderId(null)}
              aria-label="بازگشت به سفارش‌ها"
            >
              <FiChevronRight aria-hidden="true" />
            </button>
            <h3 className={styles.detailsTitle}>جزئیات سفارش</h3>
          </div>

          {cancelled && (
            <button
              type="button"
              className={styles.deleteOrderButton}
              onClick={() => setOrderToDelete(order)}
            >
              <FiTrash2 aria-hidden="true" />
              حذف سفارش
            </button>
          )}
        </div>

        <div className={styles.detailsMetaGrid}>
          <div className={styles.metaBlock}>
            <span className={styles.metaLabel}>شناسه سفارش</span>
            <strong className={styles.metaValue}>
              {formatNumber(order.id)}
            </strong>
          </div>
          <div className={styles.metaBlock}>
            <span className={styles.metaLabel}>کد پیگیری سفارش</span>
            <strong className={styles.metaValue}>
              {order.order_id || "—"}
            </strong>
          </div>
          <div className={styles.metaBlock}>
            <span className={styles.metaLabel}>تاریخ ثبت سفارش</span>
            <strong className={styles.metaValue}>
              {formatOrderDate(order.created_at)}
            </strong>
          </div>
          <div className={styles.metaBlock}>
            <span className={styles.metaLabel}>وضعیت سفارش</span>
            <span
              className={`${styles.statusBadge} ${
                styles[`status_${statusMeta.tone}`] || ""
              }`}
            >
              <StatusIcon aria-hidden="true" />
              {statusMeta.label}
            </span>
          </div>
        </div>

        <section className={styles.detailsSection}>
          <h4 className={styles.sectionHeading}>اطلاعات تحویل گیرنده</h4>
          <div className={styles.recipientGrid}>
            <div className={styles.recipientItem}>
              <span className={styles.detailLabel}>
                <FiUser aria-hidden="true" />
                نام تحویل گیرنده
              </span>
              <strong className={styles.detailValue}>
                {recipientName || "—"}
              </strong>
            </div>
            <div className={styles.recipientItem}>
              <span className={styles.detailLabel}>
                <FiPhone aria-hidden="true" />
                شماره موبایل
              </span>
              <strong className={styles.detailValue} dir="ltr">
                {customer?.user_phone || "—"}
              </strong>
            </div>
            <div className={`${styles.recipientItem} ${styles.addressItem}`}>
              <span className={styles.detailLabel}>
                <FiMapPin aria-hidden="true" />
                آدرس
              </span>
              <strong className={styles.detailValue}>
                {fullAddress || "آدرسی برای این سفارش ثبت نشده است."}
                {address?.postal_code && (
                  <small>کد پستی: {address.postal_code}</small>
                )}
              </strong>
            </div>
          </div>
        </section>

        {cancelled ? (
          <div className={styles.cancelledNotice} role="status">
            <FiXCircle aria-hidden="true" />
            <span>این سفارش لغو شده است.</span>
          </div>
        ) : (
          <section className={styles.detailsSection}>
            <h4 className={styles.sectionHeading}>وضعیت مرسوله</h4>
            <div className={styles.progressSteps}>
              {PROGRESS_STEPS.map((step, index) => {
                const StepIcon = step.icon;
                const isDone =
                  progressIndex >= 0 && index < progressIndex;
                const isActive = progressIndex === index;
                return (
                  <div
                    key={step.key}
                    className={`${styles.progressStep} ${
                      isDone ? styles.progressStepDone : ""
                    } ${isActive ? styles.progressStepActive : ""}`}
                  >
                    <span className={styles.progressIcon}>
                      <StepIcon aria-hidden="true" />
                    </span>
                    <span>{step.label}</span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <section className={styles.detailsSection}>
          <h4 className={styles.sectionHeading}>هزینه‌های سفارش</h4>
          <div className={styles.costsList}>
            <div className={styles.costRow}>
              <span>هزینه ارسال</span>
              <strong>
                {shippingPrice > 0
                  ? formatPrice(shippingPrice)
                  : "کرایه هنگام تحویل"}
              </strong>
            </div>
            {discount > 0 && (
              <div className={styles.costRow}>
                <span>تخفیف</span>
                <strong>{formatPrice(discount)}</strong>
              </div>
            )}
            <div className={`${styles.costRow} ${styles.costTotal}`}>
              <span>مبلغ کل سفارش</span>
              <strong>{formatPrice(displayTotal)}</strong>
            </div>
          </div>
        </section>

        <section className={styles.detailsSection}>
          <h4 className={styles.sectionHeading}>محصولات این سفارش</h4>
          <div className={styles.detailsProducts}>
            {items.length > 0 ? (
              items.map((item, index) => {
                const image = getProductImage(item);
                const title = getProductTitle(item);
                const attributes = getVariantAttributes(item);
                const itemPrice = item.price ?? item.product_variant?.price;
                const productId =
                  item.product_variant?.product?.id ||
                  item.product_variant?.product_id;

                return (
                  <div
                    key={`details-${order.id}-${item.id || index}`}
                    className={styles.detailsProduct}
                  >
                    <div className={styles.detailsProductImage}>
                      {image ? (
                        <img src={image} alt={title} loading="lazy" />
                      ) : (
                        <FiShoppingBag aria-hidden="true" />
                      )}
                    </div>
                    <div className={styles.detailsProductInfo}>
                      <h5 className={styles.detailsProductTitle}>{title}</h5>
                      <div className={styles.detailsProductMeta}>
                        {productId && (
                          <span>شناسه محصول: {formatNumber(productId)}</span>
                        )}
                        {attributes && <span>{attributes}</span>}
                        <span>
                          تعداد: {formatNumber(item.quantity)} عدد
                        </span>
                      </div>
                    </div>
                    {itemPrice !== null && itemPrice !== undefined && (
                      <span className={styles.detailsProductPrice}>
                        {formatPrice(itemPrice)}
                      </span>
                    )}
                  </div>
                );
              })
            ) : (
              <p className={styles.noItemsText}>
                جزئیات اقلام این سفارش در دسترس نیست.
              </p>
            )}
          </div>
        </section>
      </div>
    );
  };

  return (
    <div className={styles.ordersPage}>
      {selectedOrder ? (
        renderOrderDetails(selectedOrder)
      ) : (
        <>
          <header className={styles.pageHeader}>
            <div className={styles.pageTitleRow}>
              <span className={styles.pageIcon} aria-hidden="true">
                <FiClipboard />
              </span>
              <div>
                <span className={styles.pageKicker}>پنل کاربری</span>
                <h2 className={styles.pageTitle}>سفارش ها</h2>
              </div>
            </div>
            <p className={styles.pageDescription}>
              وضعیت سفارش‌های خود را ببینید و جزئیات هر سفارش را مدیریت کنید.
            </p>
          </header>

          <div
            className={styles.tabsBar}
            role="tablist"
            aria-label="فیلتر وضعیت سفارش‌ها"
          >
            {ORDER_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`${styles.tabButton} ${
                    isActive ? styles.tabButtonActive : ""
                  }`}
                  onClick={() => handleTabClick(tab.key)}
                >
                  <Icon aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {loading ? (
            <div className={styles.loadingState} aria-live="polite">
              <span className={styles.loader} aria-hidden="true" />
              <p>در حال بارگذاری سفارش‌ها...</p>
            </div>
          ) : error ? (
            <div className={styles.errorState} role="alert">
              <span className={styles.errorIcon} aria-hidden="true">
                <FiXCircle />
              </span>
              <h3>{error}</h3>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={() => setReloadKey((key) => key + 1)}
              >
                <FiRefreshCw aria-hidden="true" />
                تلاش دوباره
              </button>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIllustration} aria-hidden="true">
                <span className={styles.emptyRay} />
                <FiClipboard className={styles.emptyDocument} />
                <span className={styles.emptyTruck}>
                  <FiTruck />
                </span>
                <span className={styles.emptyRay} />
              </div>
              <h3>
                {activeTab === "all"
                  ? "سفارشی ثبت نشده است!"
                  : "سفارشی در این وضعیت وجود ندارد"}
              </h3>
              <p>
                {activeTab === "all"
                  ? "پس از ثبت سفارشات می‌توانید از این قسمت آن‌ها را مدیریت کنید."
                  : "برای مشاهده همه سفارش‌ها، فیلتر «همه سفارشات» را انتخاب کنید."}
              </p>
              <div className={styles.emptyActions}>
                {activeTab !== "all" && (
                  <button
                    type="button"
                    className={styles.primaryButton}
                    onClick={() => handleTabClick("all")}
                  >
                    مشاهده همه سفارشات
                  </button>
                )}
                <Link to="/shop" className={styles.outlineButton}>
                  <FiArrowLeft aria-hidden="true" />
                  مشاهده لیست محصولات
                </Link>
              </div>
            </div>
          ) : (
            <div className={styles.ordersList}>
              {filteredOrders.map((order) => renderOrderCard(order))}
            </div>
          )}
        </>
      )}

      {orderToDelete && (
        <div
          className={styles.modalOverlay}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-order-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) setOrderToDelete(null);
          }}
        >
          <div className={styles.modalCard}>
            <span className={styles.modalIcon} aria-hidden="true">
              <FiTrash2 />
            </span>
            <h3 id="delete-order-title">حذف سفارش</h3>
            <p>
              آیا از حذف سفارش با شناسه{" "}
              <strong>{formatNumber(orderToDelete.id)}</strong> مطمئن هستید؟ این
              سفارش از لیست سفارش‌های شما حذف می‌شود.
            </p>
            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.modalCancel}
                onClick={() => setOrderToDelete(null)}
              >
                انصراف
              </button>
              <button
                type="button"
                className={styles.modalConfirm}
                onClick={handleConfirmDelete}
              >
                حذف سفارش
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserOrders;

import React, { createContext, useEffect, useState } from "react";

// eslint-disable-next-line react-refresh/only-export-components
export const FavoritesContext = createContext();

const readFavorites = () => {
  try {
    const stored = JSON.parse(localStorage.getItem("favorites") || "[]");
    if (!Array.isArray(stored)) return [];
    return stored.filter(
      (item, index, list) =>
        item &&
        item.id !== undefined &&
        list.findIndex((other) => String(other?.id) === String(item.id)) ===
          index
    );
  } catch {
    return [];
  }
};

export const FavoritesProvider = ({ children }) => {
  const [favorites, setFavorites] = useState(readFavorites);

  useEffect(() => {
    try {
      localStorage.setItem("favorites", JSON.stringify(favorites));
    } catch {
      // Ignore storage errors (private mode / full storage)
    }
  }, [favorites]);

  // اضافه کردن محصول (بدون تکرار)
  const addFavorite = (product) => {
    if (!product || product.id === undefined || product.id === null) return;

    setFavorites((prev) => {
      const productId = String(product.id);
      const exists = prev.some((item) => String(item.id) === productId);

      if (exists) {
        return prev.map((item) =>
          String(item.id) === productId ? { ...item, ...product } : item
        );
      }

      return [...prev, product];
    });
  };

  // حذف محصول
  const removeFavorite = (id) => {
    setFavorites((prev) =>
      prev.filter((item) => String(item.id) !== String(id))
    );
  };

  // چک کردن اینکه محصول قبلا لایک شده یا نه
  const isFavorite = (id) =>
    favorites.some((item) => String(item.id) === String(id));

  // تعداد محصولات علاقه‌مندی‌ها
  const getFavoriteCount = () => favorites.length;

  return (
    <FavoritesContext.Provider
      value={{
        favorites,
        addFavorite,
        removeFavorite,
        isFavorite,
        getFavoriteCount,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
};

"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import type { CartItem, PublicMedicine } from "@/types/public";

const CART_STORAGE_KEY = "cliniccare_cart_v1";
const CART_EVENT = "cliniccare-cart-change";
const EMPTY_CART_JSON = "[]";

function subscribeToCart(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CART_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CART_EVENT, callback);
  };
}

function getCartSnapshot(): string {
  try {
    return window.localStorage.getItem(CART_STORAGE_KEY) ?? EMPTY_CART_JSON;
  } catch {
    return EMPTY_CART_JSON;
  }
}

function getServerCartSnapshot(): string {
  return EMPTY_CART_JSON;
}

function subscribeHydrated() {
  return () => {};
}

function writeCartToStorage(nextItems: CartItem[]) {
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(nextItems));
    window.dispatchEvent(new Event(CART_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

function parseCartItems(raw: string): CartItem[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  hasPrescriptionItems: boolean;
  hydrated: boolean;
  addItem: (medicine: PublicMedicine, quantity?: number) => void;
  updateQuantity: (medicineId: string, quantity: number) => void;
  removeItem: (medicineId: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const rawCart = useSyncExternalStore(
    subscribeToCart,
    getCartSnapshot,
    getServerCartSnapshot
  );
  const hydrated = useSyncExternalStore(
    subscribeHydrated,
    () => true,
    () => false
  );

  const items = useMemo(() => parseCartItems(rawCart), [rawCart]);

  const addItem = useCallback((medicine: PublicMedicine, quantity = 1) => {
    if (medicine.stockQuantity <= 0) {
      toast.error(`${medicine.name} is currently out of stock.`);
      return;
    }

    const effectivePrice = medicine.discountedPrice ?? medicine.price;
    const current = parseCartItems(getCartSnapshot());
    const existing = current.find((item) => item.medicineId === medicine.id);

    if (existing) {
      const nextQty = Math.min(
        existing.quantity + quantity,
        medicine.stockQuantity
      );
      if (nextQty === existing.quantity) {
        toast.warning(
          `Maximum available stock (${medicine.stockQuantity}) reached in cart.`
        );
        return;
      }
      const nextItems = current.map((item) =>
        item.medicineId === medicine.id
          ? { ...item, quantity: nextQty, maxStock: medicine.stockQuantity }
          : item
      );
      writeCartToStorage(nextItems);
      toast.success(`Updated ${medicine.name} quantity in cart.`);
      return;
    }

    const initialQty = Math.min(Math.max(1, quantity), medicine.stockQuantity);
    const nextItems: CartItem[] = [
      ...current,
      {
        medicineId: medicine.id,
        slug: medicine.slug,
        name: medicine.name,
        brand: medicine.brand,
        packSize: medicine.packSize,
        unitPrice: effectivePrice,
        originalPrice: medicine.price,
        quantity: initialQty,
        maxStock: medicine.stockQuantity,
        prescriptionRequired: medicine.prescriptionRequired,
        imageUrl: medicine.imageUrl,
      },
    ];
    writeCartToStorage(nextItems);
    toast.success(`Added ${medicine.name} to cart.`);
  }, []);

  const updateQuantity = useCallback((medicineId: string, quantity: number) => {
    const current = parseCartItems(getCartSnapshot());
    const nextItems =
      quantity <= 0
        ? current.filter((item) => item.medicineId !== medicineId)
        : current.map((item) =>
            item.medicineId === medicineId
              ? { ...item, quantity: Math.min(quantity, item.maxStock) }
              : item
          );
    writeCartToStorage(nextItems);
  }, []);

  const removeItem = useCallback((medicineId: string) => {
    const current = parseCartItems(getCartSnapshot());
    writeCartToStorage(current.filter((item) => item.medicineId !== medicineId));
    toast.info("Item removed from cart.");
  }, []);

  const clearCart = useCallback(() => {
    writeCartToStorage([]);
  }, []);

  const value = useMemo<CartContextValue>(() => {
    const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0
    );
    const hasPrescriptionItems = items.some((item) => item.prescriptionRequired);

    return {
      items,
      totalItems,
      subtotal,
      hasPrescriptionItems,
      hydrated,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    };
  }, [items, hydrated, addItem, updateQuantity, removeItem, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}

import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';

export type Status = 'Pending' | 'Processing' | 'Completed';

export interface Order {
  id: string;
  fileName: string;
  pages: number;
  copies: number;
  color: boolean;
  paperSize: string;
  price: number;
  status: Status;
  priority: number;
  createdAt: string;
}

export interface Cart {
  fileName: string | null;
  pages: number;
  copies: number;
  color: boolean;
  paperSize: string;
  // The actual File object — stored here so CheckoutPage can POST it
  file: File | null;
}

interface PrintStoreContextType {
  cart: Cart;
  setCart: React.Dispatch<React.SetStateAction<Cart>>;
  activeOrderId: string | null;
  setActiveOrderId: React.Dispatch<React.SetStateAction<string | null>>;
}

const defaultCart: Cart = {
  fileName: null,
  pages: 1,
  copies: 1,
  color: false,
  paperSize: 'A4',
  file: null,
};

const PrintStoreContext = createContext<PrintStoreContextType | undefined>(undefined);

export const PrintStoreProvider = ({ children }: { children: ReactNode }) => {
  const [cart, setCart] = useState<Cart>(defaultCart);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);

  return (
    <PrintStoreContext.Provider
      value={{
        cart,
        setCart,
        activeOrderId,
        setActiveOrderId,
      }}
    >
      {children}
    </PrintStoreContext.Provider>
  );
};

export const usePrintStore = () => {
  const context = useContext(PrintStoreContext);
  if (!context) {
    throw new Error('usePrintStore must be used within a PrintStoreProvider');
  }
  return context;
};

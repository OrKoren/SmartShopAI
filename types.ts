
export interface GroceryItem {
  id: string;
  name: string;
  quantity: string;
  category: string;
  isTaken: boolean;
  priceComparison?: PriceResult[];
}

export interface PriceResult {
  chain: string;
  price: string;
  url: string;
}

export interface ParsedItemsResponse {
  items: {
    name: string;
    quantity: string;
    category: string;
  }[];
}

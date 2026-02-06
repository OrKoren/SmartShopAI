
import React, { useState, useEffect, useCallback } from 'react';
import { GroceryItem, ParsedItemsResponse } from './types';
import { parseGroceryInput, searchItemPrices } from './services/geminiService';
import VoiceInput from './components/VoiceInput';
import PriceModal from './components/PriceModal';

const App: React.FC = () => {
  const [items, setItems] = useState<GroceryItem[]>(() => {
    const saved = localStorage.getItem('grocery-list');
    return saved ? JSON.parse(saved) : [];
  });
  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [priceData, setPriceData] = useState<{ itemName: string; data: any } | null>(null);
  const [isSearchingPrice, setIsSearchingPrice] = useState(false);

  useEffect(() => {
    localStorage.setItem('grocery-list', JSON.stringify(items));
  }, [items]);

  const handleAddItems = async (text: string) => {
    if (!text.trim()) return;
    setIsProcessing(true);
    try {
      const parsed: ParsedItemsResponse = await parseGroceryInput(text);
      const newItems: GroceryItem[] = parsed.items.map(item => ({
        id: crypto.randomUUID(),
        name: item.name,
        quantity: item.quantity,
        category: item.category,
        isTaken: false
      }));
      setItems(prev => [...newItems, ...prev]);
      setInputText('');
    } catch (error) {
      console.error("Error parsing items:", error);
      alert("מצטערים, לא הצלחנו לפענח את הרשימה. נסו שוב.");
    } finally {
      setIsProcessing(false);
    }
  };

  const toggleItem = (id: string) => {
    setItems(prev => prev.map(item => 
      item.id === id ? { ...item, isTaken: !item.isTaken } : item
    ));
  };

  const deleteItem = (id: string) => {
    setItems(prev => prev.filter(item => item.id !== id));
  };

  const clearCompleted = () => {
    setItems(prev => prev.filter(item => !item.isTaken));
  };

  const handleSearchPrice = async (item: GroceryItem) => {
    setPriceData({ itemName: item.name, data: null });
    setIsSearchingPrice(true);
    try {
      const results = await searchItemPrices(item.name);
      setPriceData({ itemName: item.name, data: results });
    } catch (error) {
      console.error("Price search error:", error);
      alert("שגיאה בחיפוש מחירים.");
    } finally {
      setIsSearchingPrice(false);
    }
  };

  const groupedItems = items.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, GroceryItem[]>);

  return (
    <div className="min-h-screen bg-gray-50 pb-24 text-gray-900">
      {/* Header */}
      <header className="bg-white shadow-sm border-b sticky top-0 z-40">
        <div className="max-w-2xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-2 rounded-lg">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">SmartShop AI</h1>
          </div>
          <button 
            onClick={clearCompleted}
            className="text-sm font-medium text-red-600 hover:text-red-700 bg-red-50 px-3 py-1 rounded-full"
          >
            נקה שנרכשו
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        {/* Empty State */}
        {items.length === 0 && !isProcessing && (
          <div className="text-center py-20 bg-white rounded-2xl border-2 border-dashed border-gray-200 mt-4">
            <div className="bg-gray-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-gray-900">הרשימה ריקה</h2>
            <p className="text-gray-500 mt-2">כתבו או אמרו מה אתם צריכים לקנות</p>
          </div>
        )}

        {/* List Content */}
        <div className="space-y-8 mt-4">
          {Object.entries(groupedItems).map(([category, categoryItems]) => {
            const itemsInCategory = categoryItems as GroceryItem[];
            return (
              <section key={category}>
                <h3 className="text-sm font-bold text-gray-600 uppercase tracking-wider mb-3 px-1">{category}</h3>
                <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
                  {itemsInCategory.map((item, idx) => (
                    <div 
                      key={item.id} 
                      className={`flex items-center justify-between p-4 ${idx !== itemsInCategory.length - 1 ? 'border-b' : ''} hover:bg-gray-50 transition-colors group`}
                    >
                      <div className="flex items-center gap-4 flex-1">
                        <button 
                          onClick={() => toggleItem(item.id)}
                          className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                            item.isTaken 
                              ? 'bg-green-500 border-green-500 text-white' 
                              : 'border-gray-300 hover:border-indigo-500'
                          }`}
                        >
                          {item.isTaken && <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>}
                        </button>
                        <div className="flex flex-col">
                          <span className={`text-lg ${item.isTaken ? 'line-through text-gray-400' : 'text-black font-semibold'}`}>
                            {item.name}
                          </span>
                          <span className="text-sm text-gray-700 font-medium">{item.quantity}</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => handleSearchPrice(item)}
                          className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          title="השוואת מחירים"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                          </svg>
                        </button>
                        <button 
                          onClick={() => deleteItem(item.id)}
                          className="p-2 text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </main>

      {/* Input Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] p-4 z-50">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <div className="flex-1 relative">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddItems(inputText)}
              placeholder="מה להוסיף? (למשל: 2 קילו תפוחים, לחם וחלב)"
              className="w-full bg-gray-100 border-none rounded-xl px-4 py-3 text-lg focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-gray-500 text-black font-medium"
              disabled={isProcessing}
            />
            {isProcessing && (
              <div className="absolute left-3 top-1/2 -translate-y-1/2">
                <div className="animate-spin h-5 w-5 border-2 border-indigo-600 border-t-transparent rounded-full"></div>
              </div>
            )}
          </div>
          
          <button 
            onClick={() => handleAddItems(inputText)}
            disabled={!inputText.trim() || isProcessing}
            className="bg-indigo-600 text-white p-3 rounded-xl hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>
          
          <VoiceInput onTranscript={handleAddItems} isProcessing={isProcessing} />
        </div>
      </div>

      {/* Price Comparison Modal */}
      {priceData && (
        <PriceModal 
          itemName={priceData.itemName}
          data={priceData.data}
          isLoading={isSearchingPrice}
          onClose={() => setPriceData(null)}
        />
      )}
    </div>
  );
};

export default App;

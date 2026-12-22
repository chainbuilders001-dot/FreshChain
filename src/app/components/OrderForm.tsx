import React, { useState } from 'react';
import { 
  AlertCircle, 
  CheckCircle2, 
  Leaf, 
  MapPin, 
  Zap, 
  ShieldCheck, 
  Camera, 
  Sparkles,
  ArrowRight,
  Info
} from 'lucide-react';
import { AnimatedBell, AnimatedLoader, AnimatedX } from './ui/AnimateIcon';
import { PsychologicalProgressBar } from './ui/ProgressBar';

export interface OrderFormProps {
  onSuccess?: (formData: any) => void;
  onCancel?: () => void;
  initialCategory?: string;
}

export const OrderForm: React.FC<OrderFormProps> = ({
  onSuccess,
  onCancel,
  initialCategory = 'Vegetables',
}) => {
  // Form fields
  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState(initialCategory);
  const [unitPrice, setUnitPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('kg');
  const [pickupAddress, setPickupAddress] = useState('');
  const [stateRegion, setStateRegion] = useState('Oyo');
  const [lga, setLga] = useState('Ibadan North');
  const [accountNumber, setAccountNumber] = useState('');
  const [bankName, setBankName] = useState('Kuda Bank');
  const [description, setDescription] = useState('');

  // UI / UX state
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);

  // Rule #1: Inline Validation Logic
  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!productName.trim()) {
      newErrors.productName = 'Please enter a valid produce name e.g., Fresh Roma Tomatoes.';
    }
    
    if (!unitPrice || Number(unitPrice) <= 0) {
      newErrors.unitPrice = 'Please enter a valid price per unit greater than ₦0.';
    }

    if (!quantity || Number(quantity) <= 0) {
      newErrors.quantity = 'Please enter available harvest quantity greater than 0.';
    }

    if (!pickupAddress.trim() || pickupAddress.trim().length < 5) {
      newErrors.pickupAddress = 'Please enter a specific pickup address or farm hub location.';
    }

    if (!accountNumber.trim() || accountNumber.length !== 10 || !/^\d+$/.test(accountNumber)) {
      newErrors.accountNumber = 'Please enter a valid 10-digit NIBSS bank account number.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setSubmitted(true);
      if (onSuccess) {
        onSuccess({
          productName,
          category,
          unitPrice: Number(unitPrice),
          quantity: Number(quantity),
          unit,
          pickupAddress,
          stateRegion,
          lga,
          bankName,
          accountNumber,
          description
        });
      }
    }, 800);
  };

  if (submitted) {
    return (
      <div className="bg-white dark:bg-gray-900 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-6 sm:p-8 text-center max-w-lg mx-auto shadow-xl transition-all">
        <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center mx-auto mb-4 text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-extrabold text-gray-900 dark:text-gray-100 mb-2">Produce Listing Created</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-6 leading-relaxed">
          Your listing for <strong className="text-emerald-700 dark:text-emerald-400">{quantity} {unit} of {productName}</strong> is now live on the FreshChain marketplace. Real-time buyers and logistics riders can now place escrow orders!
        </p>
        <div className="flex gap-3 justify-center">
          <button 
            onClick={() => {
              setSubmitted(false);
              setProductName('');
              setUnitPrice('');
              setQuantity('');
              setErrors({});
            }}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold shadow-md transition-all"
          >
            List Another Crop
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 sm:p-8 max-w-2xl mx-auto shadow-xl text-left relative">
      {/* Header */}
      <div className="flex items-center justify-between pb-6 border-b border-gray-100 dark:border-gray-800 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
              <Leaf className="w-5 h-5" />
            </span>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">List Harvest Produce</h2>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Connect directly with verified buyers & local hub logistics
          </p>
        </div>

        {onCancel && (
          <button 
            onClick={() => setCancelModalOpen(true)}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors text-gray-400 hover:text-gray-600"
            title="Close Form"
          >
            <AnimatedX animateOnHover className="w-5 h-5" />
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        
        {/* RULE #4: Logical Field Grouping — Group 1: Harvest & Crop Details */}
        <fieldset className="space-y-4 border border-gray-100 dark:border-gray-800/80 p-5 rounded-2xl bg-gray-50/50 dark:bg-gray-800/20">
          <legend className="px-2 text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Section 1: Harvest & Crop Info
          </legend>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Produce Name */}
            <div>
              <label htmlFor="order-product-name" className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                Produce / Crop Name <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="order-product-name"
                  name="productName"
                  type="text"
                  autoComplete="off"
                  required
                  value={productName}
                  onChange={(e) => {
                    setProductName(e.target.value);
                    if (errors.productName) setErrors(prev => ({ ...prev, productName: '' }));
                  }}
                  placeholder="e.g. Fresh Roma Tomatoes"
                  className={`w-full bg-white dark:bg-gray-800 border rounded-xl px-3.5 py-2.5 text-sm text-gray-900 dark:text-gray-100 focus:outline-none transition-all ${
                    errors.productName 
                      ? 'border-red-500 focus:ring-2 focus:ring-red-500/20 pr-10' 
                      : 'border-gray-200 dark:border-gray-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20'
                  }`}
                />
                {errors.productName && (
                  <AlertCircle className="w-4 h-4 text-red-500 absolute right-3 top-3 pointer-events-none" />
                )}
              </div>
              {/* RULE #1: Inline Error Message */}
              {errors.productName && (
                <p className="text-xs text-red-500 font-medium mt-1.5 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.productName}
                </p>
              )}
            </div>

            {/* Category */}
            <div>
              <label htmlFor="order-category" className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                Crop Category
              </label>
              <select
                id="order-category"
                name="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="Vegetables">Vegetables (Tomatoes, Pepper, Ugu)</option>
                <option value="Tubers">Tubers (Yam, Cassava, Potatoes)</option>
                <option value="Grains">Grains (Rice, Maize, Guinea Corn)</option>
                <option value="Fruits">Fruits (Oranges, Bananas, Mangoes)</option>
                <option value="Legumes">Legumes (Beans, Soybeans)</option>
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label htmlFor="order-description" className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
              Produce Description & Quality Notes
            </label>
            <textarea
              id="order-description"
              name="description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Organic, vine-ripened, firm texture with high shelf-life, harvested this morning."
              className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-3.5 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
        </fieldset>

        {/* RULE #4: Group 2: Pricing & Inventory */}
        <fieldset className="space-y-4 border border-gray-100 dark:border-gray-800/80 p-5 rounded-2xl bg-gray-50/50 dark:bg-gray-800/20">
          <legend className="px-2 text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5" /> Section 2: Pricing & Harvest Inventory
          </legend>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Unit Price */}
            <div>
              <label htmlFor="order-unit-price" className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                Price per Unit (₦) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-gray-400 font-bold text-sm">₦</span>
                <input
                  id="order-unit-price"
                  name="unitPrice"
                  type="number"
                  autoComplete="off"
                  required
                  value={unitPrice}
                  onChange={(e) => {
                    setUnitPrice(e.target.value);
                    if (errors.unitPrice) setErrors(prev => ({ ...prev, unitPrice: '' }));
                  }}
                  placeholder="800"
                  className={`w-full bg-white dark:bg-gray-800 border rounded-xl pl-8 pr-9 py-2.5 text-sm text-gray-900 dark:text-gray-100 focus:outline-none transition-all ${
                    errors.unitPrice 
                      ? 'border-red-500 focus:ring-2 focus:ring-red-500/20' 
                      : 'border-gray-200 dark:border-gray-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20'
                  }`}
                />
                {errors.unitPrice && (
                  <AlertCircle className="w-4 h-4 text-red-500 absolute right-3 top-3 pointer-events-none" />
                )}
              </div>
              {/* RULE #1: Inline Error */}
              {errors.unitPrice && (
                <p className="text-xs text-red-500 font-medium mt-1.5 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.unitPrice}
                </p>
              )}
            </div>

            {/* Quantity + Unit Side-by-Side */}
            <div>
              <label htmlFor="order-quantity" className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                Available Harvest Quantity <span className="text-red-500">*</span>
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    id="order-quantity"
                    name="quantity"
                    type="number"
                    autoComplete="off"
                    required
                    value={quantity}
                    onChange={(e) => {
                      setQuantity(e.target.value);
                      if (errors.quantity) setErrors(prev => ({ ...prev, quantity: '' }));
                    }}
                    placeholder="100"
                    className={`w-full bg-white dark:bg-gray-800 border rounded-xl px-3.5 py-2.5 text-sm text-gray-900 dark:text-gray-100 focus:outline-none transition-all ${
                      errors.quantity 
                        ? 'border-red-500 focus:ring-2 focus:ring-red-500/20 pr-9' 
                        : 'border-gray-200 dark:border-gray-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20'
                    }`}
                  />
                  {errors.quantity && (
                    <AlertCircle className="w-4 h-4 text-red-500 absolute right-3 top-3 pointer-events-none" />
                  )}
                </div>
                <select
                  id="order-unit"
                  name="unit"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-28 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2.5 text-sm font-semibold text-gray-900 dark:text-gray-100 focus:outline-none focus:border-emerald-500"
                >
                  <option value="kg">kg</option>
                  <option value="bag">bag</option>
                  <option value="tuber">tuber</option>
                  <option value="crate">crate</option>
                  <option value="bunch">bunch</option>
                </select>
              </div>
              {/* RULE #1: Inline Error */}
              {errors.quantity && (
                <p className="text-xs text-red-500 font-medium mt-1.5 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.quantity}
                </p>
              )}
            </div>
          </div>
        </fieldset>

        {/* RULE #4: Group 3: Pickup Location & Settlement Bank */}
        <fieldset className="space-y-4 border border-gray-100 dark:border-gray-800/80 p-5 rounded-2xl bg-gray-50/50 dark:bg-gray-800/20">
          <legend className="px-2 text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" /> Section 3: Pickup Hub & Bank Payout
          </legend>

          {/* Address */}
          <div>
            <label htmlFor="order-pickup-address" className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
              Pickup Address / Farm Aggregation Hub <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                id="order-pickup-address"
                name="pickupAddress"
                type="text"
                autoComplete="street-address"
                required
                value={pickupAddress}
                onChange={(e) => {
                  setPickupAddress(e.target.value);
                  if (errors.pickupAddress) setErrors(prev => ({ ...prev, pickupAddress: '' }));
                }}
                placeholder="e.g. Farm Gate 4, Bodija Cooperative Hub, Ibadan"
                className={`w-full bg-white dark:bg-gray-800 border rounded-xl px-3.5 py-2.5 text-sm text-gray-900 dark:text-gray-100 focus:outline-none transition-all ${
                  errors.pickupAddress 
                    ? 'border-red-500 focus:ring-2 focus:ring-red-500/20 pr-9' 
                    : 'border-gray-200 dark:border-gray-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20'
                }`}
              />
              {errors.pickupAddress && (
                <AlertCircle className="w-4 h-4 text-red-500 absolute right-3 top-3 pointer-events-none" />
              )}
            </div>
            {/* RULE #1: Inline Error */}
            {errors.pickupAddress && (
              <p className="text-xs text-red-500 font-medium mt-1.5 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.pickupAddress}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Bank Name */}
            <div>
              <label htmlFor="order-bank-name" className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                Settlement Bank
              </label>
              <select
                id="order-bank-name"
                name="bankName"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:border-emerald-500"
              >
                <option value="Kuda Bank">Kuda Microfinance Bank</option>
                <option value="GTBank">Guaranty Trust Bank (GTB)</option>
                <option value="Zenith Bank">Zenith Bank Plc</option>
                <option value="First Bank">First Bank of Nigeria</option>
                <option value="Moniepoint">Moniepoint Microfinance</option>
                <option value="OPay">OPay Digital Services</option>
              </select>
            </div>

            {/* Account Number */}
            <div>
              <label htmlFor="order-account-number" className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                NIBSS Account Number (10 Digits) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="order-account-number"
                  name="accountNumber"
                  type="text"
                  autoComplete="off"
                  required
                  maxLength={10}
                  value={accountNumber}
                  onChange={(e) => {
                    setAccountNumber(e.target.value);
                    if (errors.accountNumber) setErrors(prev => ({ ...prev, accountNumber: '' }));
                  }}
                  placeholder="2049182390"
                  className={`w-full bg-white dark:bg-gray-800 border rounded-xl px-3.5 py-2.5 text-sm font-mono text-gray-900 dark:text-gray-100 focus:outline-none transition-all ${
                    errors.accountNumber 
                      ? 'border-red-500 focus:ring-2 focus:ring-red-500/20 pr-9' 
                      : 'border-gray-200 dark:border-gray-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20'
                  }`}
                />
                {errors.accountNumber && (
                  <AlertCircle className="w-4 h-4 text-red-500 absolute right-3 top-3 pointer-events-none" />
                )}
              </div>
              {/* RULE #1: Inline Error */}
              {errors.accountNumber && (
                <p className="text-xs text-red-500 font-medium mt-1.5 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.accountNumber}
                </p>
              )}
            </div>
          </div>
        </fieldset>

        {/* Psychological Ease-Out Progress Bar during submission */}
        {isSubmitting && (
          <PsychologicalProgressBar 
            isLoading={isSubmitting} 
            label="Publishing Produce Listing to Marketplace..."
            sublabel="Fast-start ease-out progress active (0% → 75% in 150ms)"
            className="my-2"
          />
        )}

        {/* RULE #3: Primary vs Secondary CTA Hierarchy */}
        <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
          {onCancel && (
            <button
              type="button"
              onClick={() => setCancelModalOpen(true)}
              className="w-full sm:w-auto px-6 py-3 rounded-xl border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-semibold text-sm hover:bg-gray-100 dark:hover:bg-gray-800 transition-all text-center"
            >
              Cancel & Save Draft
            </button>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full sm:w-auto px-8 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <AnimatedLoader className="w-4 h-4" />
                <span>Publishing Listing...</span>
              </>
            ) : (
              <>
                <span>Publish Produce Listing</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>

      {/* RULE #5: Micro-copy & Ethical UX Dialog (No dark patterns or passive-aggressive guilt tripping) */}
      {cancelModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs" onClick={() => setCancelModalOpen(false)}>
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl text-left" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center text-emerald-600">
                <Info className="w-5 h-5" />
              </div>
              <h3 className="text-base font-extrabold text-gray-900 dark:text-gray-100">Save draft or exit?</h3>
            </div>
            
            {/* RULE #5: Empathetic, polite micro-copy */}
            <p className="text-xs text-gray-600 dark:text-gray-400 mb-6 leading-relaxed">
              We're happy to hold your entered details in draft mode so you can return anytime when your harvest is ready.
            </p>

            <div className="flex gap-2">
              <button
                onClick={() => setCancelModalOpen(false)}
                className="flex-1 py-2.5 border border-gray-300 dark:border-gray-700 rounded-xl text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"
              >
                Keep Editing
              </button>
              <button
                onClick={() => {
                  setCancelModalOpen(false);
                  if (onCancel) onCancel();
                }}
                className="flex-1 py-2.5 bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 rounded-xl text-xs font-bold hover:bg-gray-800 dark:hover:bg-gray-200 transition-all"
              >
                Exit Form
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

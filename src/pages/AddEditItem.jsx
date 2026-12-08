import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowLeft,
  Package,
  IndianRupee,
  Layers,
  FileText,
  Image as ImageIcon,
  Upload,
  Trash2,
  Barcode as BarcodeIcon,
  Save,
  Info,
} from 'lucide-react';
import { db } from '../db/database';
import { useAppStore } from '../store/useAppStore';
import ProductThumbnail from '../components/common/ProductThumbnail';

const itemSchema = z.object({
  itemCode: z.string().min(1, 'Item code is required'),
  name: z.string().min(2, 'Item name is required'),
  marathiName: z.string().min(1, 'Marathi name is required'),
  category: z.enum(['Seeds', 'Fertilizers', 'Pesticides', 'Micronutrients']),
  company: z.string().min(1, 'Company is required'),
  unit: z.string().min(1, 'Unit is required'),
  packSize: z.string().optional(),
  purchaseRate: z.coerce.number().min(0, 'Must be 0 or more'),
  saleRate: z.coerce.number().min(1, 'Sale rate is required'),
  mrp: z.coerce.number().min(0).optional(),
  openingStock: z.coerce.number().min(0),
  minStock: z.coerce.number().min(0),
  batchTracking: z.boolean(),
  barcode: z.string().optional(),
  description: z.string().optional(),
});

export default function AddEditItem() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { addToast } = useAppStore();

  const barcodeRef = useRef(null);
  const imgInputRef = useRef(null);
  const [imageUrl, setImageUrl] = useState('');
  const [addAnother, setAddAnother] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      itemCode: 'ITM0015',
      name: '',
      marathiName: '',
      category: 'Seeds',
      company: 'Syngenta',
      unit: 'Bag',
      packSize: '10 kg',
      purchaseRate: 0,
      saleRate: 0,
      mrp: 0,
      openingStock: 0,
      minStock: 5,
      batchTracking: true,
      barcode: '8901234560159',
      description: '',
    },
  });

  const barcodeVal = watch('barcode');
  const batchTrackingVal = watch('batchTracking');
  const currentName = watch('name');
  const currentCompany = watch('company');
  const currentCategory = watch('category');
  const currentPackSize = watch('packSize');

  useEffect(() => {
    async function load() {
      if (isEdit) {
        const existing = await db.items.get(Number(id));
        if (existing) {
          reset({
            itemCode: existing.itemCode || '',
            name: existing.name || '',
            marathiName: existing.marathiName || '',
            category: existing.category || 'Seeds',
            company: existing.company || '',
            unit: existing.unit || 'Bag',
            packSize: existing.packSize || '',
            purchaseRate: existing.purchaseRate ?? 0,
            saleRate: existing.saleRate ?? 0,
            mrp: existing.mrp ?? 0,
            openingStock: existing.currentStock ?? existing.openingStock ?? 0,
            minStock: existing.minStock ?? 5,
            batchTracking: Boolean(existing.batchTracking),
            barcode: existing.barcode || '',
            description: existing.description || '',
          });
          setImageUrl(existing.imageUrl || '');
        }
      } else {
        const count = await db.items.count();
        const nextNum = count + 1;
        setValue('itemCode', `ITM${String(nextNum).padStart(4, '0')}`);
        setValue('barcode', `890123456${String(nextNum).padStart(4, '0')}`);
      }
    }
    load();
  }, [id, isEdit, reset, setValue]);

  // Render SVG barcode via JsBarcode (loaded on demand)
  useEffect(() => {
    let cancelled = false;
    if (barcodeRef.current && barcodeVal && barcodeVal.trim().length >= 4) {
      import('jsbarcode').then(({ default: JsBarcode }) => {
        if (cancelled || !barcodeRef.current) return;
        try {
          JsBarcode(barcodeRef.current, barcodeVal.trim(), {
            format: 'CODE128',
            width: 1.5,
            height: 36,
            displayValue: true,
            fontSize: 11,
            margin: 4,
          });
        } catch {
          // ignore invalid intermediate input
        }
      });
    }
    return () => {
      cancelled = true;
    };
  }, [barcodeVal]);

  const handleGenerateBarcode = () => {
    const rand = String(Math.floor(100000000000 + Math.random() * 900000000000));
    setValue('barcode', `8${rand.slice(0, 12)}`);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      addToast('Image must be under 2 MB', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImageUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const onSubmit = async (data) => {
    const payload = {
      ...data,
      mrp: data.mrp || data.saleRate,
      currentStock: isEdit ? data.openingStock : data.openingStock,
      imageUrl,
    };

    if (isEdit) {
      await db.items.update(Number(id), payload);
      addToast(`Updated "${data.name}" successfully`);
      navigate('/items');
    } else {
      await db.items.add(payload);
      addToast(`Added "${data.name}" to inventory`);
      if (addAnother) {
        const count = await db.items.count();
        reset({
          itemCode: `ITM${String(count + 1).padStart(4, '0')}`,
          name: '',
          marathiName: '',
          category: 'Seeds',
          company: 'Syngenta',
          unit: 'Bag',
          packSize: '10 kg',
          purchaseRate: 0,
          saleRate: 0,
          mrp: 0,
          openingStock: 0,
          minStock: 5,
          batchTracking: true,
          barcode: `890123456${String(count + 1).padStart(4, '0')}`,
          description: '',
        });
        setImageUrl('');
      } else {
        navigate('/items');
      }
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {/* Breadcrumb & Header */}
      <div>
        <button
          type="button"
          onClick={() => navigate('/items')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#1B5E32] mb-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Items Management</span>
          <span className="text-slate-400">&gt;</span>
          <span className="text-slate-900">Add / Edit Item</span>
        </button>
        <h1 className="text-2xl font-extrabold text-[#112A1B] tracking-tight">
          {isEdit ? 'Edit Item' : 'Add / Edit Item'}
        </h1>
        <p className="text-xs text-slate-600 font-medium">
          Add a new agricultural product or update an existing item.
        </p>
      </div>

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column */}
        <div className="lg:col-span-8 space-y-4">
          {/* Item Details */}
          <div className="bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs space-y-3.5">
            <div className="flex items-center gap-2 font-bold text-sm text-[#112A1B]">
              <Package className="w-4 h-4 text-[#1B5E32]" />
              <span>Item Details</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Item Name <span className="text-red-500">*</span>
                </label>
                <input
                  {...register('name')}
                  placeholder="e.g. Bajra Seeds"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B5E32]"
                />
                {errors.name && <p className="text-red-600 mt-1">{errors.name.message}</p>}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Marathi Name <span className="text-red-500">*</span>
                </label>
                <input
                  {...register('marathiName')}
                  placeholder="उदा. बाजरी बियाणे"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B5E32]"
                />
                {errors.marathiName && <p className="text-red-600 mt-1">{errors.marathiName.message}</p>}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Category <span className="text-red-500">*</span>
                </label>
                <select
                  {...register('category')}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#1B5E32]"
                >
                  <option value="Seeds">Seeds</option>
                  <option value="Fertilizers">Fertilizers</option>
                  <option value="Pesticides">Pesticides</option>
                  <option value="Micronutrients">Micronutrients</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Company <span className="text-red-500">*</span>
                </label>
                <input
                  {...register('company')}
                  placeholder="e.g. Syngenta, IFFCO, Bayer"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B5E32]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Unit <span className="text-red-500">*</span>
                </label>
                <select
                  {...register('unit')}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#1B5E32]"
                >
                  <option value="Bag">Bag</option>
                  <option value="Bottle">Bottle</option>
                  <option value="Packet">Packet</option>
                  <option value="Kg">Kg</option>
                  <option value="Litre">Litre</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pack Size</label>
                <input
                  {...register('packSize')}
                  placeholder="e.g. 10 kg"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B5E32]"
                />
                <span className="text-[10px] text-slate-400">e.g. 10 kg, 50 kg, 500 ml</span>
              </div>
            </div>
          </div>

          {/* Pricing Details */}
          <div className="bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs space-y-3.5">
            <div className="flex items-center gap-2 font-bold text-sm text-[#112A1B]">
              <IndianRupee className="w-4 h-4 text-[#1B5E32]" />
              <span>Pricing Details</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Purchase Rate (₹) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  {...register('purchaseRate')}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B5E32]"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Sale Rate (₹) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  {...register('saleRate')}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B5E32]"
                />
                {errors.saleRate && <p className="text-red-600 mt-1">{errors.saleRate.message}</p>}
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">MRP (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  {...register('mrp')}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B5E32]"
                />
              </div>
            </div>
          </div>

          {/* Stock & Batch */}
          <div className="bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs space-y-3.5">
            <div className="flex items-center gap-2 font-bold text-sm text-[#112A1B]">
              <Layers className="w-4 h-4 text-[#1B5E32]" />
              <span>Stock &amp; Batch</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {isEdit ? 'Current Stock' : 'Opening Stock'}
                </label>
                <input
                  type="number"
                  {...register('openingStock')}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B5E32]"
                />
              </div>
              <div>
                <label className="flex items-center gap-1 font-semibold text-slate-700 mb-1">
                  <span>Minimum Stock Level</span>
                  <Info className="w-3.5 h-3.5 text-slate-400" />
                </label>
                <input
                  type="number"
                  {...register('minStock')}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B5E32]"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1 text-xs">
              <span className="font-semibold text-slate-700">Batch Tracking</span>
              <button
                type="button"
                onClick={() => setValue('batchTracking', !batchTrackingVal)}
                className={`w-10 h-5.5 rounded-full p-0.5 transition-colors cursor-pointer ${
                  batchTrackingVal ? 'bg-[#1B5E32]' : 'bg-slate-300'
                }`}
              >
                <div
                  className={`w-4.5 h-4.5 rounded-full bg-white shadow-xs transition-transform ${
                    batchTrackingVal ? 'translate-x-4.5' : 'translate-x-0'
                  }`}
                />
              </button>
              <span className="text-slate-600">Enable Batch &amp; Expiry Management</span>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-4 space-y-4">
          {/* Additional Information */}
          <div className="bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs space-y-3 text-xs">
            <div className="flex items-center gap-2 font-bold text-sm text-[#112A1B]">
              <FileText className="w-4 h-4 text-[#1B5E32]" />
              <span>Additional Information</span>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Item Code</label>
              <input
                {...register('itemCode')}
                readOnly
                className="w-full px-3 py-2 border border-slate-200 bg-slate-100 rounded-lg text-slate-700 font-semibold"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Barcode</label>
              <div className="flex items-center gap-2">
                <input
                  {...register('barcode')}
                  className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B5E32]"
                />
                <button
                  type="button"
                  onClick={handleGenerateBarcode}
                  title="Generate New Barcode"
                  className="p-2 border border-[#D7E4DB] rounded-lg hover:bg-emerald-50 text-[#1B5E32] cursor-pointer"
                >
                  <BarcodeIcon className="w-4 h-4" />
                </button>
              </div>
              <div className="mt-2 bg-slate-50 border border-slate-200 rounded-lg p-2 flex justify-center overflow-hidden">
                <svg ref={barcodeRef} />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Description / Notes</label>
              <textarea
                rows={3}
                {...register('description')}
                placeholder="Product notes, crop suitability, dosage..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B5E32]"
              />
            </div>
          </div>

          {/* Item Image */}
          <div className="bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs space-y-3 text-xs">
            <div className="flex items-center gap-2 font-bold text-sm text-[#112A1B]">
              <ImageIcon className="w-4 h-4 text-[#1B5E32]" />
              <span>Item Image (Optional)</span>
            </div>

            <div className="flex items-center gap-4">
              <ProductThumbnail
                item={{
                  name: currentName || 'Product',
                  company: currentCompany,
                  category: currentCategory,
                  packSize: currentPackSize,
                  imageUrl,
                }}
                size="lg"
              />
              <div className="space-y-2 flex-1">
                <input
                  ref={imgInputRef}
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => imgInputRef.current?.click()}
                  className="w-full py-2 px-3 bg-white hover:bg-emerald-50 border border-[#D7E4DB] rounded-lg font-semibold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-[#1B5E32]" />
                  <span>Change Image</span>
                </button>
                <button
                  type="button"
                  onClick={() => setImageUrl('')}
                  className="w-full py-2 px-3 bg-white hover:bg-red-50 border border-[#D7E4DB] rounded-lg font-semibold text-slate-600 hover:text-red-600 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
                <p className="text-[10px] text-slate-400">Supported: JPG, PNG (Max 2 MB)</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Save Bar */}
      <div className="bg-white rounded-xl border border-[#DCE8DF] px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={addAnother}
            onChange={(e) => setAddAnother(e.target.checked)}
            disabled={isEdit}
            className="w-4 h-4 accent-[#1B5E32] rounded"
          />
          <span>Add another item after saving</span>
        </label>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/items')}
            className="px-5 py-2 bg-white hover:bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-6 py-2 bg-[#1B5E32] hover:bg-[#144726] text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Item</span>
          </button>
        </div>
      </div>
    </form>
  );
}

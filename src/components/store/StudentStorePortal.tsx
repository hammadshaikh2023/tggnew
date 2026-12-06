/**
 * The Great Garden School OS - Phase 21B
 * Student School Store Portal
 * Enables students to review academic textbooks, browse approved stationery & merchandise,
 * and track counter pickup tokens for their orders.
 */

import React, { useState } from 'react';
import {
  BookOpen,
  ShoppingBag,
  Sparkles,
  QrCode,
  Package,
  CheckCircle2,
  AlertCircle,
  Search,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import {
  SchoolStoreProduct,
  SchoolStoreProductVariant,
  SchoolStoreOrder,
} from '../../types/store';
import { storeCatalogService } from '../../services/store/storeCatalogService';
import { storeVariantService } from '../../services/store/storeVariantService';
import { storeOrderService } from '../../services/store/storeOrderService';
import { storeBundleService } from '../../services/store/storeBundleService';

interface StudentPortalProps {
  session?: UserSession | null;
}

export const StudentStorePortal: React.FC<StudentPortalProps> = ({ session }) => {
  const studentId = session?.userId || 'stu-101';
  const studentName = session?.fullName || 'Liam Johnson';
  const studentGrade = 'Grade 9';

  const [activeTab, setActiveTab] = useState<'books' | 'stationery' | 'my-orders'>('books');
  const [searchQuery, setSearchQuery] = useState('');
  const [notification, setNotification] = useState<string | null>(null);

  const products = storeCatalogService.getProducts({ onlyPublished: true });
  const variants = storeVariantService.getVariants();
  const bundles = storeBundleService.getBundles({ gradeLevel: studentGrade, publicationState: 'PUBLISHED' });
  const myOrders = storeOrderService.getOrders({ beneficiaryStudentId: studentId });

  const textbooks = products.filter(
    (p) => p.productType === 'TEXTBOOK' || p.productType === 'WORKBOOK'
  );
  const stationery = products.filter(
    (p) => p.productType === 'STATIONERY' || p.productType === 'EDUCATIONAL_SUPPLY' || p.productType === 'SCHOOL_MERCHANDISE'
  );

  return (
    <div className="space-y-6">
      {/* Student Welcome Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-900">
            {studentGrade} ACADEMIC SUPPLIES
          </span>
          <h2 className="text-base font-bold text-white mt-1">Hello, {studentName}</h2>
          <p className="text-xs text-slate-400">View coursebooks, approved calculators, art supplies, and your pickup desk tokens.</p>
        </div>

        <div className="flex gap-2">
          <div className="bg-slate-950 border border-slate-800 px-3 py-2 rounded-xl text-center">
            <span className="text-[10px] text-slate-400 uppercase block">Active Orders</span>
            <span className="font-mono text-sm font-bold text-emerald-400">
              {myOrders.filter((o) => o.orderStatus !== 'COLLECTED').length}
            </span>
          </div>
        </div>
      </div>

      {notification && (
        <div className="p-3 bg-emerald-950/80 border border-emerald-800 rounded-xl text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('books')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition ${
            activeTab === 'books'
              ? 'bg-emerald-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Coursebooks ({textbooks.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('stationery')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition ${
            activeTab === 'stationery'
              ? 'bg-emerald-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Stationery & Supplies ({stationery.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('my-orders')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition ${
            activeTab === 'my-orders'
              ? 'bg-emerald-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>My Orders & Pickup Tokens ({myOrders.length})</span>
        </button>
      </div>

      {/* 1. Books Tab */}
      {activeTab === 'books' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {textbooks.map((book) => {
              const bookVariants = variants.filter((v) => v.productId === book.id);
              return (
                <div key={book.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between">
                      <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-900">
                        {book.bookDetails?.subjectName || 'Academic'}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">ISBN: {book.bookDetails?.isbn13 || 'N/A'}</span>
                    </div>
                    <h3 className="text-sm font-bold text-white mt-1.5">{book.name}</h3>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2">{book.description}</p>
                    <div className="text-[11px] text-slate-500 mt-2">
                      Author: {book.bookDetails?.author} | {book.bookDetails?.publisher}
                    </div>
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
                    <span className="text-slate-400">Retail Edition:</span>
                    <span className="font-mono font-bold text-emerald-400">
                      ${((bookVariants[0]?.studentPriceMinor || bookVariants[0]?.standardPriceMinor || 4000) / 100).toFixed(2)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. Stationery Tab */}
      {activeTab === 'stationery' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {stationery.map((item) => {
            const itemVariants = variants.filter((v) => v.productId === item.id);
            return (
              <div key={item.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-900">
                    {item.subcategory}
                  </span>
                  <h3 className="text-xs font-bold text-white mt-1">{item.name}</h3>
                  <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">{item.description}</p>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-mono text-[10px]">{itemVariants[0]?.unitOfMeasure}</span>
                  <span className="font-mono font-bold text-emerald-400">
                    ${((itemVariants[0]?.studentPriceMinor || itemVariants[0]?.standardPriceMinor || 1000) / 100).toFixed(2)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 3. My Orders & Pickup Tokens Tab */}
      {activeTab === 'my-orders' && (
        <div className="space-y-4">
          {myOrders.length === 0 ? (
            <div className="p-8 text-center bg-slate-900 border border-slate-800 rounded-xl text-slate-400 text-xs">
              No orders found for your student profile.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myOrders.map((ord) => (
                <div key={ord.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                    <div>
                      <span className="font-mono text-xs font-bold text-white">{ord.orderNumber}</span>
                      <div className="text-[10px] text-slate-400">{new Date(ord.createdAt).toLocaleDateString()}</div>
                    </div>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold border ${
                        ord.orderStatus === 'COLLECTED'
                          ? 'bg-emerald-950 border-emerald-800 text-emerald-300'
                          : 'bg-cyan-950 border-cyan-800 text-cyan-300'
                      }`}
                    >
                      {ord.orderStatus}
                    </span>
                  </div>

                  {/* Token */}
                  <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <QrCode className="w-5 h-5 text-emerald-400" />
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase block">Pickup Desk Token</span>
                        <span className="font-mono text-base font-bold text-emerald-400">{ord.verificationToken}</span>
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-400 text-right">
                      {ord.collectionWindow?.windowLabel || 'Counter Pickup'}
                    </span>
                  </div>

                  <div className="space-y-1 text-xs">
                    {ord.items.map((i) => (
                      <div key={i.id} className="flex justify-between text-slate-300">
                        <span>{i.productName} ({i.variantName})</span>
                        <span className="font-mono text-white">x{i.quantity}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

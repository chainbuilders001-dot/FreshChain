import React, { useState, useEffect } from 'react';
import { X, Bell, TrendingUp, Truck, CreditCard, Package, Check, Filter } from 'lucide-react';
import { AnimatedBell, AnimatedX } from '../app/components/ui/AnimateIcon';
import { db } from '../lib/firebase';
import { collection, query, where, onSnapshot, doc, updateDoc, writeBatch } from 'firebase/firestore';

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: 'market' | 'delivery' | 'escrow' | 'subscription';
}

interface NotificationDrawerProps {
  userId?: string;
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({ userId, isOpen, onClose }) => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [activeTab, setActiveTab] = useState<'all' | 'unread'>('all');

  useEffect(() => {
    if (!isOpen) return;

    if (!userId) {
      setNotifications([]);
      return;
    }

    // Real-time Firestore listener for logged in user
    try {
      const q = query(
        collection(db, 'notifications'),
        where('userId', '==', userId)
      );

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as NotificationItem[];
        setNotifications(docs);
      }, (err) => {
        console.warn("Firestore notifications query error:", err);
        setNotifications([]);
      });

      return () => unsubscribe();
    } catch (err) {
      console.warn("Firestore notifications query error:", err);
      setNotifications([]);
    }
  }, [isOpen, userId]);

  const markAsRead = async (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    if (userId) {
      try {
        await updateDoc(doc(db, 'notifications', id), { read: true });
      } catch (err) {
        console.warn('Failed to update notification in Firestore:', err);
      }
    }
  };

  const markAllAsRead = async () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    if (userId) {
      try {
        const batch = writeBatch(db);
        notifications.filter(n => !n.read).forEach(n => {
          batch.update(doc(db, 'notifications', n.id), { read: true });
        });
        await batch.commit();
      } catch (err) {
        console.warn('Batch mark read failed:', err);
      }
    }
  };

  if (!isOpen) return null;

  const filtered = notifications.filter(n => activeTab === 'all' || !n.read);
  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs animate-fadeIn">
      {/* Backdrop overlay */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Drawer content */}
      <div className="relative w-full max-w-sm bg-white dark:bg-gray-900 h-full shadow-2xl flex flex-col z-10 animate-in slide-in-from-right duration-200 border-l border-gray-100 dark:border-gray-800">
        
        {/* Header */}
        <div className="p-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between bg-emerald-900 text-white">
          <div className="flex items-center gap-2">
            <AnimatedBell animateOnHover className="w-5 h-5 text-emerald-300" />
            <h2 className="font-bold text-base">Notification Center</h2>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-xs bg-emerald-700 text-emerald-100 font-bold border border-emerald-600">
                {unreadCount} new
              </span>
            )}
          </div>
          <button 
            onClick={onClose} 
            className="p-1 hover:bg-emerald-800 rounded-full text-emerald-200 hover:text-white transition-colors"
            title="Close notifications"
          >
            <AnimatedX animateOnHover className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Controls */}
        <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between bg-gray-50 dark:bg-gray-800/60 text-xs">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors flex items-center gap-1 ${
                activeTab === 'all' 
                  ? 'bg-emerald-600 text-white shadow-xs' 
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              onClick={() => setActiveTab('unread')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                activeTab === 'unread' 
                  ? 'bg-emerald-600 text-white shadow-xs' 
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>
          {unreadCount > 0 && (
            <button 
              onClick={markAllAsRead}
              className="text-emerald-700 dark:text-emerald-400 font-bold hover:underline"
            >
              Mark all read
            </button>
          )}
        </div>

        {/* List Body */}
        <div className="flex-1 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-800">
          {filtered.length === 0 ? (
            <div className="p-12 text-center text-gray-400 dark:text-gray-500 text-sm space-y-2">
              <Bell className="w-8 h-8 mx-auto text-gray-300 dark:text-gray-600 stroke-[1.5]" />
              <p className="font-medium">No notifications in this view</p>
            </div>
          ) : (
            filtered.map((item) => (
              <div 
                key={item.id}
                onClick={() => markAsRead(item.id)}
                className={`p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-colors flex items-start gap-3 ${
                  !item.read ? 'bg-emerald-50/50 dark:bg-emerald-950/20' : ''
                }`}
              >
                <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center shrink-0 mt-0.5 text-emerald-700 dark:text-emerald-300">
                  {item.type === 'market' && <TrendingUp className="w-4 h-4" />}
                  {item.type === 'delivery' && <Truck className="w-4 h-4" />}
                  {item.type === 'escrow' && <CreditCard className="w-4 h-4" />}
                  {item.type === 'subscription' && <Package className="w-4 h-4" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="text-xs font-bold text-gray-900 dark:text-gray-100 truncate">{item.title}</h4>
                    <span className="text-[10px] text-gray-400 dark:text-gray-500 shrink-0 ml-2">{item.timestamp}</span>
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">{item.message}</p>
                </div>
                {!item.read && (
                  <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0 mt-1.5 ring-2 ring-emerald-200 dark:ring-emerald-900" />
                )}
              </div>
            ))
          )}
        </div>

      </div>
    </div>
  );
};

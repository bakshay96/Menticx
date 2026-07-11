'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, CreditCard, ShieldCheck, CheckCircle } from 'lucide-react';
import { useAppSelector } from '@/store/hooks';
import toast from 'react-hot-toast';

interface CheckoutData {
  razorpayOrderId: string;
  amount: number;
  currency: string;
  razorpayKeyId: string;
  studentName: string;
  studentEmail: string;
}

export default function CheckoutPage() {
  const params = useParams<{ courseId: string }>();
  const courseId = params?.courseId ?? '';
  const router = useRouter();
  const searchParams = useSearchParams();
  const checkoutType = searchParams?.get('type') || 'course';

  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const tenantName = useAppSelector((s) => s.tenant.name) || 'Academy';

  const [loading, setLoading] = useState(true);
  const [course, setCourse] = useState<{ _id: string; title: string; price: number; description: string } | null>(null);
  const [checkoutData, setCheckoutData] = useState<CheckoutData | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      toast.error('Please log in to purchase');
      router.push('/login');
      return;
    }
    fetchItemAndInitializeCheckout();
  }, [courseId, isAuthenticated, checkoutType]);

  const fetchItemAndInitializeCheckout = async () => {
    try {
      const isBatch = checkoutType === 'batch';
      const fetchUrl = isBatch
        ? `${process.env.NEXT_PUBLIC_API_URL}/batches/${courseId}`
        : `${process.env.NEXT_PUBLIC_API_URL}/courses/${courseId}`;

      // 1. Fetch details
      const itemRes = await fetch(fetchUrl, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('menticx_access_token')}`,
        },
      });
      const itemData = await itemRes.json();
      if (!itemData.success) {
        toast.error(itemData.error || 'Failed to fetch details');
        router.push('/');
        return;
      }

      // If it is a batch, calculate its active price to display correctly
      const batchData = itemData.data;
      let displayPrice = batchData.price;
      if (isBatch && batchData.discountPrice && batchData.discountPrice > 0) {
        const now = new Date();
        const startValid = !batchData.discountStartDate || now >= new Date(batchData.discountStartDate);
        const endValid = !batchData.discountEndDate || now <= new Date(batchData.discountEndDate);
        if (startValid && endValid) {
          displayPrice = batchData.discountPrice;
        }
      }

      setCourse({
        _id: batchData._id,
        title: batchData.title,
        price: displayPrice,
        description: batchData.description || '',
      });

      // 2. Initialize checkout order in backend
      const checkoutRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/orders/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('menticx_access_token')}`,
        },
        body: JSON.stringify(
          isBatch
            ? { batchId: courseId }
            : { courseId }
        ),
      });
      const checkoutJSON = await checkoutRes.json();

      if (!checkoutJSON.success) {
        // Free enrollment direct redirect
        if (checkoutJSON.data?.enrolled) {
          toast.success(isBatch ? 'Successfully enrolled in batch!' : 'Successfully enrolled in course!');
          router.push(isBatch ? '/my-courses' : `/my-courses/${courseId}`);
          return;
        }
        toast.error(checkoutJSON.error || 'Checkout initialization failed');
        router.push('/');
        return;
      }

      setCheckoutData(checkoutJSON.data);
    } catch {
      toast.error('Network error during checkout initialization');
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = () => {
    if (!checkoutData || !course) return;

    // Load Razorpay Script dynamically if not present
    if (!(window as any).Razorpay) {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => openRazorpayModal();
      document.body.appendChild(script);
    } else {
      openRazorpayModal();
    }
  };

  const openRazorpayModal = () => {
    if (!checkoutData || !course) return;

    const options = {
      key: checkoutData.razorpayKeyId,
      amount: checkoutData.amount,
      currency: checkoutData.currency,
      name: tenantName,
      description: course.title,
      order_id: checkoutData.razorpayOrderId,
      prefill: {
        name: checkoutData.studentName,
        email: checkoutData.studentEmail,
      },
      theme: {
        color: '#6366f1', // Indigo theme matching brand
      },
      handler: async (response: any) => {
        setLoading(true);
        try {
          const verifyRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/orders/verify`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${localStorage.getItem('menticx_access_token')}`,
            },
            body: JSON.stringify({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            }),
          });
          const verifyData = await verifyRes.json();

          if (verifyData.success) {
            toast.success('Payment verified successfully! 🎉');
            if (checkoutType === 'batch') {
              router.push('/my-courses');
            } else {
              router.push(`/my-courses/${courseId}`);
            }
          } else {
            toast.error(verifyData.error || 'Payment verification failed');
          }
        } catch {
          toast.error('Network error verifying payment. Please contact support.');
        } finally {
          setLoading(false);
        }
      },
      modal: {
        ondismiss: () => {
          toast.error('Payment cancelled');
        },
      },
    };

    const rzp = new (window as any).Razorpay(options);
    rzp.open();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border-4 border-indigo-500/30 border-t-indigo-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      {/* Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-lg relative z-10 animate-fade-in">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-gray-400 hover:text-white mb-6 text-sm transition-colors"
        >
          <ArrowLeft size={16} /> Back to Course
        </button>

        <div className="card border border-white/10 shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-indigo-600 p-6 text-white">
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <CreditCard /> Order Summary
            </h1>
            <p className="text-indigo-200 text-sm mt-1">Review items and proceed to secure checkout</p>
          </div>

          <div className="p-6 space-y-6">
            {/* Course details */}
            <div className="border-b border-white/5 pb-4">
              <h2 className="font-bold text-white text-lg">{course?.title}</h2>
              <p className="text-gray-400 text-xs mt-1 line-clamp-2">{course?.description}</p>
            </div>

            {/* Total */}
            <div className="flex items-center justify-between text-base">
              <span className="text-gray-400 font-medium">Grand Total</span>
              <span className="text-2xl font-extrabold text-white">
                ₹{(((course?.price ?? 0)) / 100).toLocaleString('en-IN')}
              </span>
            </div>

            {/* Pay Button */}
            <button
              onClick={handlePayment}
              className="btn btn-primary w-full btn-lg mt-4 shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2"
            >
              <ShieldCheck /> Pay Safely via Razorpay
            </button>

            {/* Badging */}
            <div className="flex justify-center items-center gap-4 text-xs text-gray-500 pt-2">
              <span className="flex items-center gap-1">
                <CheckCircle size={12} className="text-emerald-500" /> Secure SSL Connection
              </span>
              <span className="flex items-center gap-1">
                <CheckCircle size={12} className="text-emerald-500" /> Instantly Enrolled
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

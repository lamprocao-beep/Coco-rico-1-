import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Bike,
  Check,
  ChevronDown,
  ChevronUp,
  CircleDollarSign,
  ClipboardList,
  Clock3,
  Coffee,
  Copy,
  Download,
  Eye,
  EyeOff,
  GlassWater,
  Heart,
  Home,
  ImagePlus,
  LayoutGrid,
  LoaderCircle,
  MapPin,
  Menu,
  MessageCircle,
  Music,
  Minus,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  QrCode,
  Receipt,
  RefreshCw,
  Sandwich,
  Search,
  Settings,
  ShoppingCart,
  Sparkles,
  Store,
  Trash2,
  Truck,
  UsersRound,
  Utensils,
  WalletCards,
  X,
  Zap,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';

type Category = { id: string; name: string; sort_order: number; is_visible: boolean };
type Product = { id: string; category_id: string; name: string; price: number; description: string; image_url: string | null; is_available: boolean };
type Promotion = { id: string; text: string; discount_percent: number; is_active: boolean };
type PaymentMethod = { id: string; name: string; is_visible: boolean; sort_order: number };
type StoreSettings = { id: string; name: string; slogan: string; address: string; whatsapp: string; opening_time: string; closing_time: string; delivery_fee: number; minimum_order: number; table_count: number; manual_open: boolean; admin_password: string; logo_url: string | null; alarm_audio_url: string | null };
type OrderItem = { id?: string; order_id?: string; product_id: string | null; product_name: string; unit_price: number; quantity: number; note: string };
type Order = { id: string; order_number: number; customer_name: string; customer_phone: string; order_type: 'pickup' | 'delivery' | 'table'; address: string | null; reference: string | null; table_number: number | null; payment_method: string; note: string; subtotal: number; delivery_fee: number; total: number; status: string; created_at: string; updated_at: string; items?: OrderItem[] };
type CartItem = { product: Product; quantity: number; note: string };
type CommunityPost = { id: string; title: string; description: string; image_url: string; created_at: string };
type CommunityReaction = { id: string; post_id: string; visitor_id: string; visitor_name: string; emoji: string; created_at: string };
type AdminSection = 'orders' | 'products' | 'categories' | 'promos' | 'metrics' | 'local' | 'payments' | 'qr' | 'community';
type CheckoutType = 'pickup' | 'delivery' | 'table';

const categorySeed: Category[] = [
  { id: '10000000-0000-0000-0000-000000000001', name: 'Panes', sort_order: 1, is_visible: true },
  { id: '10000000-0000-0000-0000-000000000002', name: 'Jugos', sort_order: 2, is_visible: true },
  { id: '10000000-0000-0000-0000-000000000003', name: 'Batidos', sort_order: 3, is_visible: true },
  { id: '10000000-0000-0000-0000-000000000004', name: 'Extras', sort_order: 4, is_visible: true },
  { id: '10000000-0000-0000-0000-000000000005', name: 'Bebidas', sort_order: 5, is_visible: true },
  { id: '10000000-0000-0000-0000-000000000006', name: 'Otros', sort_order: 6, is_visible: true },
  { id: '10000000-0000-0000-0000-000000000007', name: 'Shawarmas', sort_order: 7, is_visible: true },
];
const menuSeed: Array<[string, string, number, string]> = [
  ['Panes', 'Pollo', 6, 'Sanguche clásico de pollo hecho al momento.'], ['Panes', 'Chicharrón', 8, 'Chicharrón doradito en pan fresco.'], ['Panes', 'Pavo', 9, 'Pavo sazonado, suave y generoso.'], ['Panes', 'Huevo', 4, 'Huevo recién preparado en pan de barrio.'], ['Panes', 'Chorihuevo', 7, 'Chorizo y huevo en un sanguche contundente.'], ['Panes', 'Pollo a la rusa', 7, 'Pollo con la clásica ensalada rusa.'], ['Panes', 'Filete pollo', 7, 'Filete de pollo preparado al momento.'], ['Panes', 'Chorizo', 5, 'Chorizo dorado en pan fresco.'], ['Panes', 'Lomo', 7, 'Lomo salteado con sabor casero.'], ['Panes', 'Lomo a lo pobre', 9, 'Lomo, huevo y plátano en versión contundente.'],
  ['Jugos', 'Piña', 7, 'Jugo natural de piña.'], ['Jugos', 'Papaya', 7, 'Jugo natural de papaya.'], ['Jugos', 'Mixto', 6, 'Mezcla fresca de frutas.'], ['Jugos', 'Melón', 7, 'Jugo natural de melón.'], ['Jugos', 'Mango', 7, 'Jugo natural de mango.'], ['Jugos', 'Arándanos', 8, 'Jugo natural de arándanos.'],
  ['Batidos', 'Fresa con leche', 9, 'Batido cremoso de fresa con leche.'], ['Batidos', 'Arándanos', 10, 'Batido cremoso de arándanos.'], ['Batidos', 'Mango', 9, 'Batido cremoso de mango.'], ['Batidos', 'Plátano', 7, 'Batido cremoso de plátano.'], ['Batidos', 'Papaya', 8, 'Batido cremoso de papaya.'], ['Batidos', 'Ponche', 9, 'Ponche especial de la casa.'],
  ['Extras', 'Huevo', 1.5, 'Huevo extra preparado al momento.'], ['Extras', 'Chorizo', 3, 'Porción extra de chorizo.'], ['Extras', 'Plátano', 1.5, 'Plátano dorado extra.'],
  ['Bebidas', 'Agua San Luis', 2.5, 'Agua San Luis personal.'], ['Bebidas', 'Inca Kola', 4.5, 'Inca Kola personal.'], ['Bebidas', 'Coca Cola', 4.5, 'Coca Cola personal.'], ['Bebidas', 'Infusiones', 4, 'Infusión caliente.'],
  ['Otros', 'Tamales', 5, 'Tamal casero de la casa.'], ['Otros', 'Humitas', 6, 'Humita casera de la casa.'],
  ['Shawarmas', 'Shawarma de pollo', 10, 'Shawarma de pollo en pan recién preparado.'], ['Shawarmas', 'Shawarma de carne mixto', 12, 'Shawarma mixto de carne con todos sus acompañamientos.'], ['Shawarmas', 'Falafel', 10, 'Shawarma de falafel crocante con salsa de la casa.'], ['Shawarmas', 'Shawarma al plato pollo', 15, 'Porción de shawarma de pollo servida al plato.'], ['Shawarmas', 'Shawarma al plato carne', 16, 'Porción de shawarma de carne servida al plato.'], ['Shawarmas', 'Shawarma al plato mixto', 17, 'Porción de shawarma mixto servida al plato.'], ['Shawarmas', 'Shawarma al plato especial de la casa', 18, 'Nuestro shawarma al plato con todo lo especial de Coco Rico.'],
];
const productSeed = (): Product[] => menuSeed.map(([category, name, price, description], index) => ({ id: `seed-${index}`, category_id: categorySeed.find((item) => item.name === category)?.id ?? '', name, price, description, image_url: null, is_available: true }));
const defaultSettings: StoreSettings = { id: 'main', name: 'COCO RICO SANGUCHERIA', slogan: 'SANGUCHES DE BARRIO, HECHOS AL MOMENTO', address: 'Ca. Santo Toribio de Mogrovejo N° 370, Urb. San Andrés, Trujillo', whatsapp: '+51 931019152', opening_time: '06:00:00', closing_time: '22:00:00', delivery_fee: 0, minimum_order: 0, table_count: 10, manual_open: true, admin_password: '', logo_url: null, alarm_audio_url: null };
const ACTIVE_ORDER_KEY = 'coco-rico-active-order';

const currency = (value: number) => `S/ ${value.toFixed(2)}`;
const normalizeText = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const orderCode = (value: number) => `#CR-${String(value).padStart(3, '0')}`;
const categoryIcon = (name: string) => ({ Panes: Utensils, Jugos: GlassWater, Batidos: Coffee, Extras: Plus, Bebidas: Zap, Otros: MoreHorizontal, Shawarmas: Sandwich }[name] ?? Menu);
const productIcon = (name: string) => name.toLowerCase().includes('jugo') || name === 'Piña' || name === 'Papaya' || name === 'Mango' || name === 'Melón' || name === 'Mixto' || name === 'Arándanos' ? GlassWater : name.toLowerCase().includes('batido') || name === 'Fresa con leche' || name === 'Ponche' ? Coffee : name.toLowerCase().includes('agua') || name.toLowerCase().includes('cola') || name === 'Inca Kola' || name === 'Infusiones' ? Zap : Utensils;
const statusLabel: Record<string, string> = { received: 'Recibido', preparing: 'En preparación', ready: 'Listo', on_the_way: 'En camino', delivered: 'Entregado', cancelled: 'Cancelado' };
const typeLabel: Record<CheckoutType, string> = { pickup: 'Recojo en local', delivery: 'Delivery', table: 'Consumo en mesa' };
const CREMAS = ['Mayonesa', 'Ají', 'Aceituna', 'Ketchup', 'Mostaza', 'Ajo'];
const CREMA_CATEGORIES = ['Panes', 'Shawarmas'];
const COMMUNITY_REACTIONS = ['❤️', '😍', '🔥', '😋', '👍', '😮', '😂'];
const COMMUNITY_VISITOR_KEY = 'coco-rico-community-visitor';
const COMMUNITY_VISITOR_NAME_KEY = 'coco-rico-community-visitor-name';

function requestBrowserNotifications() {
  if (!('Notification' in window) || Notification.permission === 'granted' || Notification.permission === 'denied') return;
  void Notification.requestPermission();
}

function sendBrowserNotification(title: string, body: string) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try { new Notification(title, { body, icon: undefined }); } catch { /* some browsers require a service worker; the in-app popup still shows */ }
  if ('vibrate' in navigator) { try { navigator.vibrate([300, 120, 300]); } catch { /* unsupported */ } }
}

function playAlarmTones() {
  const context = new AudioContext();
  [0, 0.35, 0.7].forEach((delay) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = delay === 0.35 ? 520 : 740;
    oscillator.type = 'sine';
    gain.gain.setValueAtTime(0.0001, context.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.35, context.currentTime + delay + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + delay + 0.25);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(context.currentTime + delay);
    oscillator.stop(context.currentTime + delay + 0.28);
  });
}

async function compressCommunityImage(file: File): Promise<string> {
  const source = await createImageBitmap(file);
  const maxWidth = 1400;
  const scale = Math.min(1, maxWidth / source.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  const context = canvas.getContext('2d');
  if (!context) { source.close(); throw new Error('Image processing unavailable'); }
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  source.close();
  return canvas.toDataURL('image/jpeg', 0.82);
}

function playReadyTone() {
  const context = new AudioContext();
  [0, 0.25].forEach((delay) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = delay === 0 ? 880 : 1180;
    oscillator.type = 'sine';
    gain.gain.setValueAtTime(0.0001, context.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.3, context.currentTime + delay + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + delay + 0.2);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(context.currentTime + delay);
    oscillator.stop(context.currentTime + delay + 0.22);
  });
}

function App() {
  const [categories, setCategories] = useState<Category[]>(categorySeed);
  const [products, setProducts] = useState<Product[]>(productSeed());
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [payments, setPayments] = useState<PaymentMethod[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(defaultSettings);
  const [orders, setOrders] = useState<Order[]>([]);
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>([]);
  const [communityReactions, setCommunityReactions] = useState<CommunityReaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'customer' | 'admin'>('customer');
  const [customerTab, setCustomerTab] = useState<'home' | 'community'>('home');
  const [adminSection, setAdminSection] = useState<AdminSection>('orders');
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [adminError, setAdminError] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('Todo');
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [productNote, setProductNote] = useState('');
  const [productCremas, setProductCremas] = useState<string[]>([]);
  const [productQuantity, setProductQuantity] = useState(1);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState(1);
  const [trackingOpen, setTrackingOpen] = useState(false);
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [customerForm, setCustomerForm] = useState({ name: '', phone: '', type: 'pickup' as CheckoutType, address: '', reference: '', table: '', payment: '', note: '' });
  const [toast, setToast] = useState('');
  const [newOrderAlert, setNewOrderAlert] = useState<Order | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productEditorOpen, setProductEditorOpen] = useState(false);
  const [productForm, setProductForm] = useState({ name: '', price: '', category_id: '', description: '', image_url: '', is_available: true });
  const [qrImages, setQrImages] = useState<Record<string, string>>({});
  const [newCategory, setNewCategory] = useState('');
  const [newPromo, setNewPromo] = useState({ text: '', discount_percent: '0' });
  const [newPayment, setNewPayment] = useState('');
  const [filterOrders, setFilterOrders] = useState('Todos');
  const [communityVisitorId] = useState(() => {
    const saved = window.localStorage.getItem(COMMUNITY_VISITOR_KEY);
    if (saved) return saved;
    const created = crypto.randomUUID();
    window.localStorage.setItem(COMMUNITY_VISITOR_KEY, created);
    return created;
  });
  const [communityVisitorName, setCommunityVisitorName] = useState(() => window.localStorage.getItem(COMMUNITY_VISITOR_NAME_KEY) || 'Cliente');
  const previousOrderIds = useRef<string[]>([]);
  const lastNotifiedStatus = useRef('');
  const tableFromUrl = useMemo(() => new URLSearchParams(window.location.search).get('mesa'), []);

  const showToast = useCallback((message: string) => { setToast(message); window.setTimeout(() => setToast(''), 3200); }, []);

  function saveLogoFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result);
      if (result.length > 1800000) { showToast('El logo es demasiado pesado'); return; }
      void saveSettings({ logo_url: result });
    };
    reader.readAsDataURL(file);
  }

  function saveAlarmFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result);
      if (result.length > 3500000) { showToast('El audio es demasiado pesado'); return; }
      void saveSettings({ alarm_audio_url: result });
      showToast('Alarma personalizada guardada');
    };
    reader.readAsDataURL(file);
  }

  const playAlarm = useCallback(() => {
    if (!settings.alarm_audio_url) { playAlarmTones(); return; }
    const audio = new Audio(settings.alarm_audio_url);
    let plays = 0;
    audio.onended = () => { plays += 1; if (plays < 3) { audio.currentTime = 0; void audio.play().catch(() => playAlarmTones()); } };
    void audio.play().catch(() => playAlarmTones());
  }, [settings.alarm_audio_url]);

  const loadData = useCallback(async () => {
    const [settingsResult, categoriesResult, productsResult, promosResult, paymentsResult, ordersResult, communityPostsResult, communityReactionsResult] = await Promise.all([
      supabase.from('store_settings_public').select('*').eq('id', 'main').maybeSingle(),
      supabase.from('categories').select('*').order('sort_order'),
      supabase.from('products').select('*').order('created_at'),
      supabase.from('promotions').select('*').order('created_at', { ascending: false }),
      supabase.from('payment_methods').select('*').order('sort_order'),
      supabase.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }),
      supabase.from('community_posts').select('*').order('created_at', { ascending: false }),
      supabase.from('community_reactions').select('*').order('created_at'),
    ]);
    if (settingsResult.data) setSettings((current) => ({ ...current, ...settingsResult.data as Partial<StoreSettings> }));
    if (categoriesResult.data?.length) setCategories(categoriesResult.data as Category[]);
    if (productsResult.data?.length) setProducts(productsResult.data as Product[]);
    if (promosResult.data) setPromotions(promosResult.data as Promotion[]);
    if (paymentsResult.data) setPayments(paymentsResult.data as PaymentMethod[]);
    if (ordersResult.data) setOrders((ordersResult.data as Array<Order & { order_items?: OrderItem[] }>).map((order) => ({ ...order, items: order.order_items ?? [] })));
    if (communityPostsResult.data) setCommunityPosts(communityPostsResult.data as CommunityPost[]);
    if (communityReactionsResult.data) setCommunityReactions(communityReactionsResult.data as CommunityReaction[]);
    setLoading(false);
  }, []);

  useEffect(() => { void loadData(); }, [loadData]);
  useEffect(() => { if (tableFromUrl) setCustomerForm((current) => ({ ...current, type: 'table', table: tableFromUrl })); }, [tableFromUrl]);
  useEffect(() => {
    if (mode !== 'admin' && !trackingOpen && !trackedOrder) return;
    const timer = window.setInterval(() => { void loadData(); }, 5000);
    return () => window.clearInterval(timer);
  }, [loadData, mode, trackingOpen, trackedOrder]);
  useEffect(() => {
    const saved = window.localStorage.getItem(ACTIVE_ORDER_KEY);
    if (!saved) return;
    try {
      const parsed = JSON.parse(saved) as { id: string; phone: string };
      void (async () => {
        const { data } = await supabase.from('orders').select('*, order_items(*)').eq('id', parsed.id).eq('customer_phone', parsed.phone).maybeSingle();
        if (!data) { window.localStorage.removeItem(ACTIVE_ORDER_KEY); return; }
        const order = data as Order & { order_items: OrderItem[] };
        if (order.status === 'delivered' || order.status === 'cancelled') { window.localStorage.removeItem(ACTIVE_ORDER_KEY); return; }
        setTrackedOrder({ ...order, items: order.order_items });
      })();
    } catch { window.localStorage.removeItem(ACTIVE_ORDER_KEY); }
  }, []);
  useEffect(() => {
    if (!adminUnlocked || !orders.length) return;
    const ids = orders.map((order) => order.id);
    const newest = orders[0];
    if (previousOrderIds.current.length && newest && !previousOrderIds.current.includes(newest.id) && newest.status === 'received') {
      setNewOrderAlert(newest);
      sendBrowserNotification(`Nuevo pedido ${orderCode(newest.order_number)}`, `${newest.customer_name} · ${currency(newest.total)}`);
      if (soundEnabled) playAlarm();
      window.open(`https://wa.me/51931019152?text=${encodeURIComponent(`Nuevo pedido ${orderCode(newest.order_number)} de ${newest.customer_name}`)}`, '_blank', 'noopener,noreferrer');
    }
    previousOrderIds.current = ids;
  }, [orders, adminUnlocked, playAlarm, soundEnabled]);
  useEffect(() => {
    if (!trackedOrder) return;
    const latest = orders.find((order) => order.id === trackedOrder.id);
    if (!latest || latest.status === trackedOrder.status) return;
    const nextOrder = { ...latest, items: latest.items?.length ? latest.items : trackedOrder.items };
    setTrackedOrder(nextOrder);
    const notificationKey = `${latest.id}:${latest.status}`;
    if ((latest.status === 'ready' || latest.status === 'on_the_way') && lastNotifiedStatus.current !== notificationKey) {
      lastNotifiedStatus.current = notificationKey;
      playReadyTone();
      sendBrowserNotification(`Tu pedido ${orderCode(latest.order_number)} está listo`, latest.order_type === 'delivery' ? 'Ya está en camino.' : 'Pasa a recogerlo en Coco Rico.');
      showToast(latest.order_type === 'delivery' ? 'Tu pedido ya está en camino' : 'Tu pedido ya está listo para recoger');
    }
    if (latest.status === 'delivered' || latest.status === 'cancelled') window.localStorage.removeItem(ACTIVE_ORDER_KEY);
  }, [orders, showToast, trackedOrder]);

  const visibleCategories = useMemo(() => categories.filter((category) => category.is_visible).sort((a, b) => a.sort_order - b.sort_order), [categories]);
  const activePromotion = promotions.find((promotion) => promotion.is_active);
  const filteredProducts = useMemo(() => {
    const query = normalizeText(search ?? '');
    return products.filter((product) => {
      if (!product) return false;
      if (mode !== 'admin' && !product.is_available) return false;
      const categoryName = categories.find((category) => category.id === product.category_id)?.name ?? '';
      if (query) return normalizeText(product.name ?? '').includes(query) || normalizeText(product.description ?? '').includes(query) || normalizeText(categoryName).includes(query);
      return selectedCategory === 'Todo' || categoryName === selectedCategory;
    });
  }, [categories, mode, products, search, selectedCategory]);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const deliveryFee = customerForm.type === 'delivery' ? Number(settings.delivery_fee) : 0;
  const cartTotal = subtotal + deliveryFee;
  const isOpen = settings.manual_open && isWithinHours(settings.opening_time, settings.closing_time);
  const filteredOrders = orders.filter((order) => filterOrders === 'Todos' || (filterOrders === 'Pendientes' ? order.status === 'received' : filterOrders === 'En preparación' ? order.status === 'preparing' : filterOrders === 'Listos' ? order.status === 'ready' || order.status === 'on_the_way' : order.status === 'delivered'));

  function isWithinHours(opening: string, closing: string) {
    const now = new Date();
    const current = now.getHours() * 60 + now.getMinutes();
    const [openHour, openMinute] = opening.slice(0, 5).split(':').map(Number);
    const [closeHour, closeMinute] = closing.slice(0, 5).split(':').map(Number);
    const open = openHour * 60 + openMinute;
    const close = closeHour * 60 + closeMinute;
    return open <= close ? current >= open && current < close : current >= open || current < close;
  }

  function addToCart(product: Product, quantity = 1, note = '') {
    setCart((current) => {
      const existing = current.find((item) => item.product.id === product.id && item.note === note);
      if (existing) return current.map((item) => item === existing ? { ...item, quantity: item.quantity + quantity } : item);
      return [...current, { product, quantity, note }];
    });
    setSelectedProduct(null);
    setProductQuantity(1);
    setProductNote('');
    setProductCremas([]);
    showToast(`${product.name} agregado al carrito`);
  }

  function updateCartItem(index: number, delta: number) {
    setCart((current) => current.flatMap((item, itemIndex) => itemIndex !== index ? [item] : item.quantity + delta <= 0 ? [] : [{ ...item, quantity: item.quantity + delta }]));
  }

  function openCheckout() {
    if (!cart.length) return;
    setCheckoutStep(1);
    setCheckoutOpen(true);
    setCartOpen(false);
    setCustomerForm((current) => ({ ...current, payment: current.payment || payments.find((payment) => payment.is_visible)?.name || '' }));
  }

  async function submitOrder() {
    if (!customerForm.name || !customerForm.phone || !customerForm.payment || (customerForm.type === 'delivery' && !customerForm.address) || (customerForm.type === 'table' && !customerForm.table)) {
      showToast('Completa los datos que faltan para continuar');
      return;
    }
    const orderPayload = { customer_name: customerForm.name, customer_phone: customerForm.phone, order_type: customerForm.type, address: customerForm.address || null, reference: customerForm.reference || null, table_number: customerForm.type === 'table' ? Number(customerForm.table) : null, payment_method: customerForm.payment, note: customerForm.note, subtotal, delivery_fee: deliveryFee, total: cartTotal, status: 'received' };
    const { data, error } = await supabase.from('orders').insert(orderPayload).select().maybeSingle();
    if (error || !data) { showToast('No pudimos guardar el pedido. Intenta nuevamente.'); return; }
    const order = data as Order;
    const items = cart.map((item) => ({ order_id: order.id, product_id: item.product.id.startsWith('seed-') ? null : item.product.id, product_name: item.product.name, unit_price: item.product.price, quantity: item.quantity, note: item.note }));
    const { error: itemsError } = await supabase.from('order_items').insert(items);
    if (itemsError) { showToast('El pedido se guardó, pero faltaron sus productos.'); return; }
    const message = [`*NUEVO PEDIDO COCO RICO ${orderCode(order.order_number)}*`, `Cliente: ${customerForm.name}`, `Teléfono: ${customerForm.phone}`, `Tipo: ${typeLabel[customerForm.type]}`, customerForm.type === 'delivery' ? `Dirección: ${customerForm.address}${customerForm.reference ? ` (${customerForm.reference})` : ''}` : customerForm.type === 'table' ? `Mesa: ${customerForm.table}` : '', ...cart.map((item) => `${item.quantity}x ${item.product.name} - ${currency(item.product.price * item.quantity)}${item.note ? ` (${item.note})` : ''}`), `Total: ${currency(cartTotal)} - Pago: ${customerForm.payment}`].filter(Boolean).join('\n');
    setOrders((current) => [{ ...order, items }, ...current]);
    setCart([]);
    setCheckoutOpen(false);
    setTrackedOrder({ ...order, items });
    window.localStorage.setItem(ACTIVE_ORDER_KEY, JSON.stringify({ id: order.id, phone: customerForm.phone }));
    requestBrowserNotifications();
    setTrackingOpen(true);
    window.open(`https://wa.me/51931019152?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    showToast(`Pedido ${orderCode(order.order_number)} enviado`);
  }

  function updateCustomerField(field: keyof typeof customerForm, value: string) { setCustomerForm((current) => ({ ...current, [field]: value })); }
  function openProductEditor(product?: Product) {
    setEditingProduct(product ?? null);
    setProductEditorOpen(true);
    setProductForm(product ? { name: product.name, price: String(product.price), category_id: product.category_id, description: product.description, image_url: product.image_url ?? '', is_available: product.is_available } : { name: '', price: '', category_id: categories[0]?.id ?? '', description: '', image_url: '', is_available: true });
  }
  async function saveProduct() {
    if (!productForm.name || !productForm.price || !productForm.category_id) { showToast('Completa nombre, precio y categoría'); return; }
    const payload = { name: productForm.name, price: Number(productForm.price), category_id: productForm.category_id, description: productForm.description, image_url: productForm.image_url || null, is_available: productForm.is_available };
    const result = editingProduct ? await supabase.from('products').update(payload).eq('id', editingProduct.id).select().maybeSingle() : await supabase.from('products').insert(payload).select().maybeSingle();
    if (result.error || !result.data) { showToast('No pudimos guardar el plato'); return; }
    setProducts((current) => editingProduct ? current.map((product) => product.id === editingProduct.id ? result.data as Product : product) : [...current, result.data as Product]);
    setEditingProduct(null); setProductEditorOpen(false); showToast('Plato guardado');
  }
  async function deleteProduct(product: Product) { if (!window.confirm(`¿Eliminar ${product.name}?`)) return; const { error } = await supabase.from('products').delete().eq('id', product.id); if (!error) { setProducts((current) => current.filter((item) => item.id !== product.id)); showToast('Plato eliminado'); } }
  async function updateOrderStatus(order: Order, status: string) { const { error } = await supabase.from('orders').update({ status, updated_at: new Date().toISOString() }).eq('id', order.id); if (!error) { setOrders((current) => current.map((item) => item.id === order.id ? { ...item, status } : item)); showToast(`Pedido ${orderCode(order.order_number)} actualizado`); } }
  async function saveSettings(patch: Partial<StoreSettings>) { const next = { ...settings, ...patch }; setSettings(next); const { error } = await supabase.from('store_settings').update(patch).eq('id', 'main'); if (error) showToast('No pudimos guardar ese cambio'); }
  async function addCategory() { if (!newCategory.trim()) return; const row = { id: crypto.randomUUID(), name: newCategory.trim(), sort_order: categories.length + 1, is_visible: true }; const { error } = await supabase.from('categories').insert(row); if (!error) { setCategories((current) => [...current, row]); setNewCategory(''); } }
  async function updateCategory(category: Category, patch: Partial<Category>) { const { error } = await supabase.from('categories').update(patch).eq('id', category.id); if (!error) setCategories((current) => current.map((item) => item.id === category.id ? { ...item, ...patch } : item)); }
  async function deleteCategory(category: Category) { if (products.some((product) => product.category_id === category.id)) { showToast('Mueve sus platos antes de eliminarla'); return; } const { error } = await supabase.from('categories').delete().eq('id', category.id); if (!error) setCategories((current) => current.filter((item) => item.id !== category.id)); }
  async function addPromotion() { if (!newPromo.text.trim()) return; const row = { text: newPromo.text.trim(), discount_percent: Number(newPromo.discount_percent) || 0, is_active: true }; const { data, error } = await supabase.from('promotions').insert(row).select().maybeSingle(); if (!error && data) { setPromotions((current) => [data as Promotion, ...current]); setNewPromo({ text: '', discount_percent: '0' }); } }
  async function updatePromotion(promotion: Promotion, patch: Partial<Promotion>) { const { error } = await supabase.from('promotions').update(patch).eq('id', promotion.id); if (!error) setPromotions((current) => current.map((item) => item.id === promotion.id ? { ...item, ...patch } : item)); }
  async function deletePromotion(promotion: Promotion) { const { error } = await supabase.from('promotions').delete().eq('id', promotion.id); if (!error) setPromotions((current) => current.filter((item) => item.id !== promotion.id)); }
  async function addPayment() { if (!newPayment.trim()) return; const row = { name: newPayment.trim(), is_visible: true, sort_order: payments.length + 1 }; const { data, error } = await supabase.from('payment_methods').insert(row).select().maybeSingle(); if (!error && data) { setPayments((current) => [...current, data as PaymentMethod]); setNewPayment(''); } }
  async function updatePayment(payment: PaymentMethod, patch: Partial<PaymentMethod>) { const { error } = await supabase.from('payment_methods').update(patch).eq('id', payment.id); if (!error) setPayments((current) => current.map((item) => item.id === payment.id ? { ...item, ...patch } : item)); }
  async function deletePayment(payment: PaymentMethod) { const { error } = await supabase.from('payment_methods').delete().eq('id', payment.id); if (!error) setPayments((current) => current.filter((item) => item.id !== payment.id)); }

  if (loading) return <div className="app-shell loading-shell"><LoaderCircle className="spin" size={34} /><span>Preparando tu mesa...</span></div>;
  if (mode === 'admin' && !adminUnlocked) return <AdminLogin password={adminPassword} setPassword={setAdminPassword} error={adminError} onBack={() => setMode('customer')} onLogin={async () => { const { data, error } = await supabase.rpc('verify_admin_password', { p_password: adminPassword }); if (!error && data === true) { setAdminUnlocked(true); setAdminError(''); } else setAdminError('Contraseña incorrecta'); }} />;
  return <div className="app-shell">
    {mode === 'customer' ? <CustomerView settings={settings} isOpen={isOpen} activePromotion={activePromotion} visibleCategories={visibleCategories} selectedCategory={selectedCategory} setSelectedCategory={setSelectedCategory} search={search} setSearch={setSearch} products={filteredProducts} categories={categories} onProduct={(product) => { setSelectedProduct(product); setProductQuantity(1); setProductNote(''); setProductCremas([]); }} onWhatsApp={() => window.open(`https://wa.me/51931019152`, '_blank', 'noopener,noreferrer')} onTrack={() => { requestBrowserNotifications(); setTrackingOpen(true); }} hasActiveOrder={!!trackedOrder} onFollow={() => showToast('Muy pronto encontrarás nuestras novedades aquí')} onAdmin={() => { setMode('admin'); setAdminSection('orders'); setAdminUnlocked(false); }} /> : <AdminView section={adminSection} setSection={setAdminSection} settings={settings} orders={filteredOrders} allOrders={orders} categories={categories} products={products} promotions={promotions} payments={payments} filterOrders={filterOrders} setFilterOrders={setFilterOrders} onBack={() => { setMode('customer'); setAdminUnlocked(false); }} onStatus={updateOrderStatus} onProductEdit={openProductEditor} onProductDelete={deleteProduct} onCategoryUpdate={updateCategory} onCategoryDelete={deleteCategory} newCategory={newCategory} setNewCategory={setNewCategory} onCategoryAdd={addCategory} newPromo={newPromo} setNewPromo={setNewPromo} onPromoAdd={addPromotion} onPromoUpdate={updatePromotion} onPromoDelete={deletePromotion} newPayment={newPayment} setNewPayment={setNewPayment} onPaymentAdd={addPayment} onPaymentUpdate={updatePayment} onPaymentDelete={deletePayment} onSettingsSave={saveSettings} onLogoFile={saveLogoFile} onAlarmFile={saveAlarmFile} soundEnabled={soundEnabled} setSoundEnabled={setSoundEnabled} onTestSound={playAlarm} onRefresh={loadData} onShowToast={showToast} onQrImages={setQrImages} qrImages={qrImages} />}
    {mode === 'customer' && <CartBar count={cartCount} total={cartTotal} onClick={() => setCartOpen(true)} />}
    {selectedProduct && <ProductModal product={selectedProduct} categoryName={categories.find((category) => category.id === selectedProduct.category_id)?.name ?? ''} quantity={productQuantity} setQuantity={setProductQuantity} note={productNote} setNote={setProductNote} selectedCremas={productCremas} toggleCrema={(crema) => setProductCremas((current) => current.includes(crema) ? current.filter((item) => item !== crema) : [...current, crema])} onClose={() => setSelectedProduct(null)} onAdd={() => addToCart(selectedProduct, productQuantity, [productNote, productCremas.length ? `Cremas: ${productCremas.join(', ')}` : ''].filter(Boolean).join(' · '))} />}
    {cartOpen && <CartSheet cart={cart} subtotal={subtotal} deliveryFee={deliveryFee} total={cartTotal} updateItem={updateCartItem} onClose={() => setCartOpen(false)} onCheckout={openCheckout} />}
    {checkoutOpen && <CheckoutSheet form={customerForm} step={checkoutStep} setStep={setCheckoutStep} setField={updateCustomerField} subtotal={subtotal} deliveryFee={deliveryFee} total={cartTotal} settings={settings} payments={payments.filter((payment) => payment.is_visible)} onClose={() => setCheckoutOpen(false)} onSubmit={submitOrder} />}
    {trackingOpen && <TrackingSheet order={trackedOrder} onClose={() => setTrackingOpen(false)} />}
    {productEditorOpen && <ProductEditor product={editingProduct} form={productForm} setForm={setProductForm} categories={categories} onClose={() => { setProductEditorOpen(false); setEditingProduct(null); }} onSave={saveProduct} />}
    {newOrderAlert && <NewOrderAlert order={newOrderAlert} onView={() => { setNewOrderAlert(null); setAdminSection('orders'); }} onMute={() => setSoundEnabled(false)} />}
    {toast && <div className="toast"><Check size={18} />{toast}</div>}
  </div>;
}

function AdminLogin({ password, setPassword, error, onBack, onLogin }: { password: string; setPassword: (value: string) => void; error: string; onBack: () => void; onLogin: () => void }) {
  return <div className="app-shell admin-login"><button className="icon-button light-button" onClick={onBack}><ArrowLeft size={22} /></button><div className="login-mark"><Store size={42} /><span>COCO RICO</span><small>ADMINISTRACIÓN</small></div><div className="login-card"><p className="eyebrow">Acceso privado</p><h1>Panel de cocina</h1><p>Administra tus pedidos y tu carta desde el celular.</p><label>Contraseña<input autoFocus type="password" inputMode="numeric" value={password} onChange={(event) => setPassword(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && onLogin()} placeholder="Ingresa tu contraseña" /></label>{error && <div className="form-error">{error}</div>}<button className="primary-button full-button" onClick={onLogin}>ENTRAR AL PANEL <ArrowRight size={20} /></button><span className="login-hint">Contraseña inicial: 1234</span></div></div>;
}

function CustomerView({ settings, isOpen, activePromotion, visibleCategories, selectedCategory, setSelectedCategory, search, setSearch, products, categories, onProduct, onWhatsApp, onTrack, onFollow, onAdmin, hasActiveOrder }: { settings: StoreSettings; isOpen: boolean; activePromotion?: Promotion; visibleCategories: Category[]; selectedCategory: string; setSelectedCategory: (value: string) => void; search: string; setSearch: (value: string) => void; products: Product[]; categories: Category[]; onProduct: (product: Product) => void; onWhatsApp: () => void; onTrack: () => void; onFollow: () => void; onAdmin: () => void; hasActiveOrder: boolean }) {
  return <main className="customer-page"><header className="brand-header"><div className="brand-top"><div className="brand-logo"><div className="logo-icon">{settings.logo_url ? <img src={settings.logo_url} alt="Logo Coco Rico" /> : <Utensils size={22} />}</div><div><strong>COCO RICO</strong><span>SANGUCHERIA</span></div></div><span className={`open-badge ${isOpen ? 'is-open' : 'is-closed'}`}><span />{isOpen ? 'ABIERTO' : 'CERRADO'}</span></div><p className="slogan">{settings.slogan}</p><div className="address-line"><MapPin size={15} />{settings.address}</div><div className="header-actions"><button onClick={onWhatsApp}><MessageCircle size={19} />Escríbenos</button><button onClick={onFollow}><Heart size={19} />Síguenos</button>{hasActiveOrder && <button onClick={onTrack}><ClipboardList size={19} />Ver mi pedido</button>}</div></header><section className="menu-content"><div className="search-box"><Search size={22} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="¿Qué se te antoja hoy?" /><kbd>⌘ K</kbd></div><div className="category-scroll"><button className={selectedCategory === 'Todo' ? 'active' : ''} onClick={() => setSelectedCategory('Todo')}><LayoutGrid size={20} />Todo</button>{visibleCategories.map((category) => { const Icon = categoryIcon(category.name); return <button key={category.id} className={selectedCategory === category.name ? 'active' : ''} onClick={() => setSelectedCategory(category.name)}><Icon size={20} />{category.name}</button>; })}</div>{activePromotion && <div className="promo-banner"><div className="promo-icon"><Sparkles size={22} /></div><div><small>PROMOCIÓN ACTIVA</small><strong>{activePromotion.text}</strong></div>{activePromotion.discount_percent > 0 && <b>-{activePromotion.discount_percent}%</b>}</div>}<div className="section-heading"><div><p className="eyebrow">Carta del día</p><h1>{selectedCategory === 'Todo' ? 'Elige tu antojo' : selectedCategory}</h1></div><span>{products.length} opciones</span></div>{products.length ? <div className="product-grid">{products.map((product) => <ProductCard key={product.id} product={product} category={categories.find((category) => category.id === product.category_id)?.name ?? ''} onClick={() => onProduct(product)} />)}</div> : <div className="empty-card"><Search size={34} /><h3>No se encontraron resultados</h3><p>Prueba con otra palabra o categoría.</p></div>}</section><footer className="customer-footer"><p>© Coco Rico Sanguchería · Trujillo</p><button onClick={onAdmin}><Settings size={16} />Acceso a la administración</button></footer></main>;
}

function ProductCard({ product, category, onClick }: { product: Product; category: string; onClick: () => void }) {
  const Icon = productIcon(product.name);
  return <article className={`product-card ${!product.is_available ? 'sold-out' : ''}`} onClick={onClick}><div className="product-visual">{product.image_url ? <img src={product.image_url} alt={product.name} loading="lazy" /> : <><Icon size={37} strokeWidth={1.5} /><span>{category}</span></>}</div><div className="product-info"><span className="product-category">{category}</span><h3>{product.name}</h3><p>{product.description}</p><div className="product-bottom"><strong>{currency(product.price)}</strong>{product.is_available ? <button aria-label={`Agregar ${product.name}`} onClick={(event) => { event.stopPropagation(); onClick(); }}><Plus size={22} /></button> : <span className="sold-label">AGOTADO</span>}</div></div></article>;
}

function CartBar({ count, total, onClick }: { count: number; total: number; onClick: () => void }) {
  return <button className="cart-bar" onClick={onClick}><span className="cart-bar-icon"><ShoppingCart size={21} /><b>{count}</b></span><span><small>Tu pedido</small><strong>VER CARRITO · {count} {count === 1 ? 'elemento' : 'elementos'}</strong></span><b>{currency(total)}</b><ArrowRight size={22} /></button>;
}

function ProductModal({ product, categoryName, quantity, setQuantity, note, setNote, selectedCremas, toggleCrema, onClose, onAdd }: { product: Product; categoryName: string; quantity: number; setQuantity: (value: number) => void; note: string; setNote: (value: string) => void; selectedCremas: string[]; toggleCrema: (crema: string) => void; onClose: () => void; onAdd: () => void }) {
  const Icon = productIcon(product.name ?? '');
  const showCremas = CREMA_CATEGORIES.includes(categoryName ?? '');
  const safeCremas = Array.isArray(selectedCremas) ? selectedCremas : [];
  const price = Number(product.price) || 0;
  const name = product.name || 'Producto del día';
  const description = product.description || 'Preparado al momento en Coco Rico.';
  return <div className="overlay"><div className="bottom-sheet product-sheet"><button className="sheet-close" onClick={onClose}><X size={22} /></button><div className="detail-visual">{product.image_url ? <img src={product.image_url} alt={name} /> : <><Icon size={74} strokeWidth={1.2} /><span>COCO RICO</span></>}</div><div className="sheet-body"><p className="eyebrow">{name}</p><h2>{name}</h2><p className="detail-description">{description}</p><strong className="detail-price">{currency(price)}</strong>{showCremas && <div className="crema-section"><span className="input-title">¿Con qué cremas lo deseas? (opcional)</span><div className="crema-chips">{CREMAS.map((crema) => <button key={crema} type="button" className={safeCremas.includes(crema) ? 'selected' : ''} onClick={() => toggleCrema(crema)}>{safeCremas.includes(crema) && <Check size={15} />}{crema}</button>)}</div></div>}<label className="field-label">Nota especial<textarea value={note ?? ''} onChange={(event) => setNote(event.target.value)} placeholder="Ej: sin cebolla, bien tostado" /></label><div className="quantity-row"><span>Cantidad</span><div className="quantity-control"><button type="button" onClick={() => setQuantity(Math.max(1, quantity - 1))}><Minus size={20} /></button><b>{quantity}</b><button type="button" onClick={() => setQuantity(quantity + 1)}><Plus size={20} /></button></div></div><button className="primary-button full-button" onClick={onAdd}>AGREGAR · {currency(price * quantity)} <ShoppingCart size={20} /></button></div></div></div>;
}

function CartSheet({ cart, subtotal, deliveryFee, total, updateItem, onClose, onCheckout }: { cart: CartItem[]; subtotal: number; deliveryFee: number; total: number; updateItem: (index: number, delta: number) => void; onClose: () => void; onCheckout: () => void }) {
  return <div className="overlay"><div className="bottom-sheet cart-sheet"><div className="sheet-heading"><div><p className="eyebrow">Tu selección</p><h2>Tu carrito</h2></div><button className="sheet-close static" onClick={onClose}><X size={22} /></button></div>{cart.length ? <div className="cart-list">{cart.map((item, index) => { const Icon = productIcon(item.product.name); return <div className="cart-item" key={`${item.product.id}-${item.note}`}><div className="mini-visual"><Icon size={24} /></div><div className="cart-item-info"><strong>{item.product.name}</strong>{item.note && <small>{item.note}</small>}<span>{currency(item.product.price)} c/u</span></div><div className="mini-quantity"><button onClick={() => updateItem(index, -1)}><Minus size={16} /></button><b>{item.quantity}</b><button onClick={() => updateItem(index, 1)}><Plus size={16} /></button></div></div>})}</div> : <div className="empty-card compact"><ShoppingCart size={33} /><h3>Tu carrito está vacío</h3><p>Agrega algo rico para comenzar.</p></div>}<div className="totals"><div><span>Subtotal</span><b>{currency(subtotal)}</b></div><div><span>Delivery</span><b>{deliveryFee ? currency(deliveryFee) : 'Gratis'}</b></div><div className="grand-total"><span>Total</span><b>{currency(total)}</b></div></div><button className="primary-button full-button" disabled={!cart.length} onClick={onCheckout}>CONTINUAR PEDIDO <ArrowRight size={20} /></button></div></div>;
}

function CheckoutSheet({ form, step, setStep, setField, subtotal, deliveryFee, total, settings, payments, onClose, onSubmit }: { form: { name: string; phone: string; type: CheckoutType; address: string; reference: string; table: string; payment: string; note: string }; step: number; setStep: (value: number) => void; setField: (field: keyof typeof form, value: string) => void; subtotal: number; deliveryFee: number; total: number; settings: StoreSettings; payments: PaymentMethod[]; onClose: () => void; onSubmit: () => void }) {
  return <div className="overlay"><div className="bottom-sheet checkout-sheet"><div className="sheet-heading"><div><p className="eyebrow">Paso {step} de 3</p><h2>Completa tu pedido</h2></div><button className="sheet-close static" onClick={onClose}><X size={22} /></button></div><div className="stepper"><span className={step >= 1 ? 'active' : ''}>1</span><i /><span className={step >= 2 ? 'active' : ''}>2</span><i /><span className={step >= 3 ? 'active' : ''}>3</span></div>{step === 1 && <div className="form-stack"><label>¿Cómo te llamas?<input value={form.name} onChange={(event) => setField('name', event.target.value)} placeholder="Tu nombre" /></label><label>Tu teléfono<input type="tel" inputMode="tel" value={form.phone} onChange={(event) => setField('phone', event.target.value)} placeholder="987 654 321" /></label><div><span className="input-title">¿Cómo recibes tu pedido?</span><div className="choice-grid">{(['pickup', 'delivery', 'table'] as CheckoutType[]).map((type) => <button key={type} className={form.type === type ? 'selected' : ''} onClick={() => setField('type', type)}>{type === 'pickup' ? <Store size={22} /> : type === 'delivery' ? <Bike size={22} /> : <Utensils size={22} />}<span>{typeLabel[type]}</span></button>)}</div></div></div>}{step === 2 && <div className="form-stack">{form.type === 'delivery' && <><label>Dirección de entrega<input value={form.address} onChange={(event) => setField('address', event.target.value)} placeholder="Ej: Av. Larco 123" /></label><label>Referencia<textarea value={form.reference} onChange={(event) => setField('reference', event.target.value)} placeholder="Ej: puerta azul, frente al parque" /></label></>}{form.type === 'table' && <div><span className="input-title">Elige tu mesa</span><div className="table-grid">{Array.from({ length: settings.table_count }, (_, index) => String(index + 1)).map((table) => <button key={table} className={form.table === table ? 'selected' : ''} onClick={() => setField('table', table)}>Mesa {table}</button>)}</div><p className="helper-text"><QrCode size={16} /> También puedes entrar escaneando el QR de tu mesa.</p></div>}{form.type === 'pickup' && <div className="info-panel"><MapPin size={22} /><div><strong>Recojo en local</strong><p>{settings.address}</p></div></div>}<label>Nota para el local<textarea value={form.note} onChange={(event) => setField('note', event.target.value)} placeholder="Ej: tocar el timbre" /></label></div>}{step === 3 && <div className="form-stack"><div><span className="input-title">Método de pago</span><div className="payment-list">{payments.map((payment) => <button key={payment.id} className={form.payment === payment.name ? 'selected' : ''} onClick={() => setField('payment', payment.name)}><CircleDollarSign size={20} />{payment.name}<Check className="payment-check" size={18} /></button>)}</div></div><div className="checkout-summary"><span>Total a pagar</span><strong>{currency(total)}</strong><small>Subtotal {currency(subtotal)} · {deliveryFee ? `Delivery ${currency(deliveryFee)}` : 'Delivery gratis'}</small></div></div>}<div className="sheet-actions">{step > 1 && <button className="secondary-button" onClick={() => setStep(step - 1)}><ArrowLeft size={18} />Atrás</button>}{step < 3 ? <button className="primary-button" onClick={() => setStep(step + 1)}>Continuar <ArrowRight size={18} /></button> : <button className="confirm-button" onClick={onSubmit}><MessageCircle size={20} />CONFIRMAR POR WHATSAPP</button>}</div></div></div>;
}

function TrackingSheet({ order, onClose }: { order: Order | null; onClose: () => void }) {
  const steps = ['Recibido', 'En preparación', 'Listo', order?.order_type === 'delivery' ? 'En camino' : 'Listo para recoger', 'Entregado'];
  const progress = order ? ({ received: 0, preparing: 1, ready: 2, on_the_way: 3, delivered: 4 }[order.status] ?? 0) : -1;
  return <div className="overlay"><div className="bottom-sheet tracking-sheet"><div className="sheet-heading"><div><p className="eyebrow">Seguimiento en vivo</p><h2>¿Dónde está mi pedido?</h2></div><button className="sheet-close static" onClick={onClose}><X size={22} /></button></div>{!order ? <div className="tracking-form"><p>Aquí verás el estado de tu pedido en cuanto lo confirmes. Cada cambio te llegará con una notificación.</p></div> : <><div className="tracking-intro"><div className="success-mark"><Check size={29} /></div><div><span>Pedido {orderCode(order.order_number)}</span><strong>{statusLabel[order.status]}</strong></div><button className="icon-button" onClick={onClose}><X size={18} /></button></div><div className="progress-track">{steps.map((step, index) => <div className={`progress-step ${index <= progress ? 'done' : ''}`} key={step}><div><span>{index < progress ? <Check size={15} /> : index + 1}</span>{index < steps.length - 1 && <i />}</div><small>{step}</small></div>)}</div><div className="eta-card"><Clock3 size={24} /><div><span>Tiempo estimado</span><strong>{order.status === 'delivered' ? '¡Gracias por visitarnos!' : '15–20 min'}</strong></div></div><div className="tracking-items">{order.items?.map((item) => <div key={item.id ?? item.product_name}><span>{item.quantity}x {item.product_name}</span><b>{currency(item.unit_price * item.quantity)}</b></div>)}</div><div className="tracking-total"><span>Total</span><strong>{currency(order.total)}</strong></div></>}</div></div>;
}

function AdminView({ section, setSection, settings, orders, allOrders, categories, products, promotions, payments, filterOrders, setFilterOrders, onBack, onStatus, onProductEdit, onProductDelete, onCategoryUpdate, onCategoryDelete, newCategory, setNewCategory, onCategoryAdd, newPromo, setNewPromo, onPromoAdd, onPromoUpdate, onPromoDelete, newPayment, setNewPayment, onPaymentAdd, onPaymentUpdate, onPaymentDelete, onSettingsSave, onLogoFile, onAlarmFile, soundEnabled, setSoundEnabled, onTestSound, onRefresh, onShowToast, onQrImages, qrImages }: { section: AdminSection; setSection: (value: AdminSection) => void; settings: StoreSettings; orders: Order[]; allOrders: Order[]; categories: Category[]; products: Product[]; promotions: Promotion[]; payments: PaymentMethod[]; filterOrders: string; setFilterOrders: (value: string) => void; onBack: () => void; onStatus: (order: Order, status: string) => void; onProductEdit: (product?: Product) => void; onProductDelete: (product: Product) => void; onCategoryUpdate: (category: Category, patch: Partial<Category>) => void; onCategoryDelete: (category: Category) => void; newCategory: string; setNewCategory: (value: string) => void; onCategoryAdd: () => void; newPromo: { text: string; discount_percent: string }; setNewPromo: (value: { text: string; discount_percent: string }) => void; onPromoAdd: () => void; onPromoUpdate: (promotion: Promotion, patch: Partial<Promotion>) => void; onPromoDelete: (promotion: Promotion) => void; newPayment: string; setNewPayment: (value: string) => void; onPaymentAdd: () => void; onPaymentUpdate: (payment: PaymentMethod, patch: Partial<PaymentMethod>) => void; onPaymentDelete: (payment: PaymentMethod) => void; onSettingsSave: (patch: Partial<StoreSettings>) => void; onLogoFile: (file: File) => void; onAlarmFile: (file: File) => void; soundEnabled: boolean; setSoundEnabled: (value: boolean) => void; onTestSound: () => void; onRefresh: () => Promise<void>; onShowToast: (message: string) => void; onQrImages: (value: Record<string, string>) => void; qrImages: Record<string, string> }) {
  const nav = [{ id: 'orders', label: 'Pedidos', icon: ClipboardList }, { id: 'products', label: 'Platones', icon: Utensils }, { id: 'categories', label: 'Categorías', icon: LayoutGrid }, { id: 'promos', label: 'Promos', icon: Sparkles }, { id: 'metrics', label: 'Métricas', icon: Receipt }, { id: 'local', label: 'Local', icon: Store }, { id: 'payments', label: 'Pagos', icon: WalletCards }, { id: 'qr', label: 'QR', icon: QrCode }] as const;
  return <main className="admin-page"><header className="admin-header"><div className="admin-header-top"><div><span className="admin-kicker">COCO RICO SANGUCHERIA</span><h1>PANEL DE COCINA</h1></div><span className="live-dot"><span />EN VIVO</span></div><div className="admin-header-actions"><button onClick={onBack}><Eye size={17} />Ver carta</button><button onClick={() => { setSoundEnabled(!soundEnabled); onShowToast(soundEnabled ? 'Sonido silenciado' : 'Sonido activado'); }}><Bell size={17} />{soundEnabled ? 'Sonido activo' : 'Silenciado'}</button></div></header><div className="admin-content">{section === 'orders' && <OrdersSection orders={orders} filter={filterOrders} setFilter={setFilterOrders} onStatus={onStatus} onTestSound={onTestSound} soundEnabled={soundEnabled} hasCustomAlarm={!!settings.alarm_audio_url} onAlarmFile={onAlarmFile} onRemoveAlarm={() => onSettingsSave({ alarm_audio_url: null })} />} {section === 'products' && <ProductsSection products={products} categories={categories} onEdit={onProductEdit} onDelete={onProductDelete} />} {section === 'categories' && <CategoriesSection categories={categories} newCategory={newCategory} setNewCategory={setNewCategory} onAdd={onCategoryAdd} onUpdate={onCategoryUpdate} onDelete={onCategoryDelete} />} {section === 'promos' && <PromosSection promotions={promotions} newPromo={newPromo} setNewPromo={setNewPromo} onAdd={onPromoAdd} onUpdate={onPromoUpdate} onDelete={onPromoDelete} />} {section === 'metrics' && <MetricsSection orders={allOrders} onRefresh={onRefresh} onShowToast={onShowToast} />} {section === 'local' && <LocalSection settings={settings} onSave={onSettingsSave} onLogoFile={onLogoFile} />} {section === 'payments' && <PaymentsSection payments={payments} newPayment={newPayment} setNewPayment={setNewPayment} onAdd={onPaymentAdd} onUpdate={onPaymentUpdate} onDelete={onPaymentDelete} />} {section === 'qr' && <QrSection settings={settings} qrImages={qrImages} onQrImages={onQrImages} onShowToast={onShowToast} />}</div><nav className="admin-nav">{nav.map(({ id, label, icon: Icon }) => <button key={id} className={section === id ? 'active' : ''} onClick={() => setSection(id)}><Icon size={21} /><span>{label}</span></button>)}</nav></main>;
}

function OrdersSection({ orders, filter, setFilter, onStatus, onTestSound, soundEnabled, hasCustomAlarm, onAlarmFile, onRemoveAlarm }: { orders: Order[]; filter: string; setFilter: (value: string) => void; onStatus: (order: Order, status: string) => void; onTestSound: () => void; soundEnabled: boolean; hasCustomAlarm: boolean; onAlarmFile: (file: File) => void; onRemoveAlarm: () => void }) {
  const filters = ['Todos', 'Pendientes', 'En preparación', 'Listos', 'Entregados'];
  return <section className="admin-section"><div className="section-heading admin-heading"><div><p className="eyebrow">Operación de hoy</p><h2>Pedidos</h2></div><button className="icon-button outlined" onClick={onTestSound}><Bell size={19} /></button></div><div className="order-alert-setting"><div><Bell size={20} /><div><strong>Alarma de pedidos nuevos</strong><span>{soundEnabled ? (hasCustomAlarm ? 'Alarma personalizada activa' : 'Ding-dong activo · 3 avisos') : 'Sonido silenciado'}</span></div></div><button onClick={onTestSound}>Probar</button></div><div className="order-alert-setting"><div><Music size={20} /><div><strong>Sonido personalizado</strong><span>{hasCustomAlarm ? 'Se reproduce tu archivo en cada pedido nuevo' : 'Usa el ding-dong por defecto'}</span></div></div><div className="logo-actions"><label className="primary-button small-button">ELEGIR AUDIO<input type="file" accept="audio/*" hidden onChange={(event) => { const file = event.target.files?.[0]; if (file) onAlarmFile(file); event.target.value = ''; }} /></label>{hasCustomAlarm && <button className="secondary-button" onClick={onRemoveAlarm}>Quitar</button>}</div></div><div className="filter-scroll">{filters.map((item) => <button key={item} className={filter === item ? 'active' : ''} onClick={() => setFilter(item === 'Pendientes' ? 'Pendientes' : item)}>{item}</button>)}</div><div className="admin-list">{orders.map((order) => <OrderCard key={order.id} order={order} onStatus={onStatus} />)}{!orders.length && <div className="empty-card"><ClipboardList size={33} /><h3>No hay pedidos en este filtro</h3><p>Los nuevos pedidos aparecerán aquí.</p></div>}</div></section>;
}

function OrderCard({ order, onStatus }: { order: Order; onStatus: (order: Order, status: string) => void }) {
  const [expanded, setExpanded] = useState(order.status === 'received');
  const nextStatus: Record<string, string> = { received: 'preparing', preparing: 'ready', ready: order.order_type === 'delivery' ? 'on_the_way' : 'delivered', on_the_way: 'delivered' };
  return <article className={`order-card status-${order.status}`}><div className="order-card-top"><div><span className="order-code">{orderCode(order.order_number)}</span><h3>{order.customer_name}</h3></div><div className="order-card-meta"><strong>{currency(order.total)}</strong><span>{new Date(order.created_at).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}</span></div></div><div className="order-tags"><span><Phone size={14} />{order.customer_phone}</span><span>{order.order_type === 'delivery' ? <Truck size={14} /> : order.order_type === 'table' ? <Utensils size={14} /> : <Store size={14} />}{typeLabel[order.order_type]}{order.table_number ? ` · Mesa ${order.table_number}` : ''}</span></div><button className="order-expand" onClick={() => setExpanded(!expanded)}>{expanded ? 'Ocultar productos' : 'Ver productos'}{expanded ? <ChevronUp size={17} /> : <ChevronDown size={17} />}</button>{expanded && <div className="order-details">{order.items?.map((item) => <div key={item.id ?? item.product_name}><span>{item.quantity}x {item.product_name}{item.note && <small> · {item.note}</small>}</span><b>{currency(item.unit_price * item.quantity)}</b></div>)}{order.address && <p><MapPin size={15} />{order.address}{order.reference ? ` · ${order.reference}` : ''}</p>}{order.note && <p><MoreHorizontal size={15} />{order.note}</p>}</div>}<div className="status-line"><span className={`status-pill ${order.status}`}>{statusLabel[order.status]}</span>{nextStatus[order.status] && <button className="status-action" onClick={() => onStatus(order, nextStatus[order.status])}>{nextStatus[order.status] === 'preparing' ? 'EN PREPARACIÓN' : nextStatus[order.status] === 'ready' ? 'MARCAR LISTO' : nextStatus[order.status] === 'on_the_way' ? 'EN CAMINO' : 'ENTREGADO'} <ArrowRight size={16} /></button>}</div></article>;
}

function ProductsSection({ products, categories, onEdit, onDelete }: { products: Product[]; categories: Category[]; onEdit: (product?: Product) => void; onDelete: (product: Product) => void }) {
  const [search, setSearch] = useState('');
  const list = products.filter((product) => normalizeText(product?.name ?? '').includes(normalizeText(search ?? '')));
  return <section className="admin-section"><div className="section-heading admin-heading"><div><p className="eyebrow">Carta editable</p><h2>Platones</h2></div><button className="primary-button small-button" onClick={() => onEdit()}>+ Nuevo plato</button></div><div className="search-box compact-search"><Search size={20} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar plato..." /></div><div className="admin-list product-admin-list">{list.map((product) => <article className="admin-product-card" key={product.id}><div className="admin-product-visual">{(() => { const Icon = productIcon(product.name); return <Icon size={28} />; })()}</div><div className="admin-product-data"><strong>{product.name}</strong><span>{categories.find((category) => category.id === product.category_id)?.name} · {currency(product.price)}</span><button className={`availability ${product.is_available ? 'available' : 'unavailable'}`} onClick={() => onEdit(product)}>{product.is_available ? 'DISPONIBLE' : 'AGOTADO'}</button></div><div className="row-actions"><button onClick={() => onEdit(product)}><Pencil size={18} /></button><button onClick={() => onDelete(product)}><Trash2 size={18} /></button></div></article>)}</div></section>;
}

function CategoriesSection({ categories, newCategory, setNewCategory, onAdd, onUpdate, onDelete }: { categories: Category[]; newCategory: string; setNewCategory: (value: string) => void; onAdd: () => void; onUpdate: (category: Category, patch: Partial<Category>) => void; onDelete: (category: Category) => void }) {
  return <section className="admin-section"><div className="admin-copy"><p className="eyebrow">Ordena tu carta</p><h2>Categorías</h2><p>Renombra, ordena u oculta las categorías que ven tus clientes.</p></div><div className="add-row"><input value={newCategory} onChange={(event) => setNewCategory(event.target.value)} placeholder="Nueva categoría..." /><button className="primary-button" onClick={onAdd}>Agregar</button></div><div className="settings-list">{[...categories].sort((a, b) => a.sort_order - b.sort_order).map((category) => <div className="category-row" key={category.id}><input value={category.name} onChange={(event) => onUpdate(category, { name: event.target.value })} /><input className="sort-input" type="number" min="1" value={category.sort_order} onChange={(event) => onUpdate(category, { sort_order: Number(event.target.value) })} /><button className={`visibility-button ${category.is_visible ? 'visible' : ''}`} onClick={() => onUpdate(category, { is_visible: !category.is_visible })}>{category.is_visible ? <Eye size={17} /> : <EyeOff size={17} />}{category.is_visible ? 'Visible' : 'Oculta'}</button><button className="danger-icon" onClick={() => onDelete(category)}><Trash2 size={18} /></button></div>)}</div></section>;
}

function PromosSection({ promotions, newPromo, setNewPromo, onAdd, onUpdate, onDelete }: { promotions: Promotion[]; newPromo: { text: string; discount_percent: string }; setNewPromo: (value: { text: string; discount_percent: string }) => void; onAdd: () => void; onUpdate: (promotion: Promotion, patch: Partial<Promotion>) => void; onDelete: (promotion: Promotion) => void }) {
  return <section className="admin-section"><div className="admin-copy"><p className="eyebrow">Haz que vuelvan</p><h2>Promociones</h2><p>Aparecen arriba de la carta con su marcador de descuento.</p></div><div className="promo-form"><input value={newPromo.text} onChange={(event) => setNewPromo({ ...newPromo, text: event.target.value })} placeholder="Ej: Combo sanguche + chicha a S/ 20" /><div><input type="number" min="0" max="100" value={newPromo.discount_percent} onChange={(event) => setNewPromo({ ...newPromo, discount_percent: event.target.value })} placeholder="%" /><button className="primary-button" onClick={onAdd}>+ Agregar promoción</button></div></div><div className="settings-list">{promotions.map((promotion) => <div className="promo-row" key={promotion.id}><strong>{promotion.discount_percent}%</strong><input value={promotion.text} onChange={(event) => onUpdate(promotion, { text: event.target.value })} /><button className={`visibility-button ${promotion.is_active ? 'visible' : ''}`} onClick={() => onUpdate(promotion, { is_active: !promotion.is_active })}>{promotion.is_active ? 'Activa' : 'Inactiva'}</button><button className="danger-icon" onClick={() => onDelete(promotion)}><Trash2 size={18} /></button></div>)}</div></section>;
}

function MetricsSection({ orders, onRefresh, onShowToast }: { orders: Order[]; onRefresh: () => Promise<void>; onShowToast: (message: string) => void }) {
  const now = new Date();
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const weekStart = dayStart - 6 * 86400000;
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const yearStart = new Date(now.getFullYear(), 0, 1).getTime();
  const completed = orders.filter((order) => order.status !== 'cancelled');
  const totalBetween = (start: number) => completed.filter((order) => new Date(order.created_at).getTime() >= start).reduce((sum, order) => sum + Number(order.total), 0);
  const countBetween = (start: number) => completed.filter((order) => new Date(order.created_at).getTime() >= start).length;
  const sold = new Map<string, { units: number; total: number }>();
  completed.forEach((order) => order.items?.forEach((item) => { const current = sold.get(item.product_name) ?? { units: 0, total: 0 }; sold.set(item.product_name, { units: current.units + item.quantity, total: current.total + item.unit_price * item.quantity }); }));
  const topProducts = [...sold.entries()].sort((a, b) => b[1].units - a[1].units).slice(0, 4);
  const daily = Array.from({ length: 14 }, (_, index) => { const date = new Date(dayStart - (13 - index) * 86400000); const key = date.toLocaleDateString('es-PE', { day: '2-digit', month: 'short' }); const value = completed.filter((order) => new Date(order.created_at).toDateString() === date.toDateString()).reduce((sum, order) => sum + Number(order.total), 0); return { key, value }; });
  const max = Math.max(...daily.map((item) => item.value), 1);
  function downloadReport() { const csv = ['Pedido,Cliente,Fecha,Tipo,Estado,Total', ...orders.map((order) => `${orderCode(order.order_number)},${order.customer_name},${new Date(order.created_at).toLocaleString('es-PE')},${typeLabel[order.order_type]},${statusLabel[order.status]},${order.total}`)].join('\n'); const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = `coco-rico-reporte-${now.toISOString().slice(0, 10)}.csv`; link.click(); URL.revokeObjectURL(url); onShowToast('Informe descargado'); }
  return <section className="admin-section"><div className="admin-copy"><p className="eyebrow">Números que importan</p><h2>Métricas de ventas</h2><p>Lo que vendiste hoy, la semana, el mes y el año.</p></div><div className="metric-grid"><MetricCard label="Hoy" value={totalBetween(dayStart)} count={countBetween(dayStart)} /><MetricCard label="Esta semana" value={totalBetween(weekStart)} count={countBetween(weekStart)} /><MetricCard label="Este mes" value={totalBetween(monthStart)} count={countBetween(monthStart)} /><MetricCard label={`Año ${now.getFullYear()}`} value={totalBetween(yearStart)} count={countBetween(yearStart)} /></div><div className="metric-highlight"><div><span>Ticket promedio</span><strong>{currency(completed.length ? completed.reduce((sum, order) => sum + Number(order.total), 0) / completed.length : 0)}</strong></div><div><span>Producto más vendido</span><strong>{topProducts[0]?.[0] ?? 'Sin ventas aún'}</strong></div><div><span>Categoría más vendida</span><strong>En preparación</strong></div></div><div className="chart-card"><div className="chart-title"><strong>VENTAS POR DÍA</strong><span>ÚLTIMOS 14 DÍAS</span></div><div className="bar-chart">{daily.map((item) => <div className="bar-column" key={item.key}><div className="bar" style={{ height: `${Math.max(item.value / max * 100, item.value ? 10 : 3)}%` }} title={currency(item.value)} /><small>{item.key}</small></div>)}</div></div><div className="ranking-card"><div className="chart-title"><strong>PLATOS MÁS VENDIDOS</strong><span>AÑO {now.getFullYear()}</span></div>{topProducts.length ? topProducts.map(([name, data], index) => <div className="ranking-row" key={name}><b>{index + 1}</b><span>{name}</span><small>{data.units} un.</small><strong>{currency(data.total)}</strong></div>) : <p className="muted-line">Aún no hay ventas para mostrar.</p>}</div><div className="report-actions"><button className="secondary-button" onClick={() => void onRefresh()}><RefreshCw size={18} />Actualizar</button><button className="primary-button" onClick={downloadReport}><Download size={18} />Descargar informe</button></div></section>;
}

function MetricCard({ label, value, count }: { label: string; value: number; count: number }) { return <div className="metric-card"><span>{label}</span><strong>{currency(value)}</strong><small>{count} pedidos</small></div>; }

function LocalSection({ settings, onSave, onLogoFile }: { settings: StoreSettings; onSave: (patch: Partial<StoreSettings>) => void; onLogoFile: (file: File) => void }) {
  const field = (key: keyof StoreSettings, label: string, type = 'text') => <label>{label}<input type={type} value={String(settings[key])} onChange={(event) => onSave({ [key]: type === 'number' ? Number(event.target.value) : event.target.value })} /></label>;
  return <section className="admin-section"><div className="admin-copy"><p className="eyebrow">Tu negocio</p><h2>Local</h2><p>Todo lo que cambies aquí se refleja en la carta y en los pedidos.</p></div><div className="form-stack admin-form"><div className="logo-editor"><span>Logo de Coco Rico</span>{settings.logo_url ? <img src={settings.logo_url} alt="Logo actual" /> : <div className="logo-placeholder"><Utensils size={26} /></div>}<div className="logo-actions"><label className="primary-button small-button">SUBIR IMAGEN<input type="file" accept="image/*" hidden onChange={(event) => { const file = event.target.files?.[0]; if (file) onLogoFile(file); event.target.value = ''; }} /></label>{settings.logo_url && <button className="secondary-button" onClick={() => onSave({ logo_url: null })}>Quitar</button>}</div><small>Aparece arriba de la carta. Usa una imagen cuadrada y liviana.</small></div>{field('name', 'Nombre del local')}{field('address', 'Dirección')}{field('whatsapp', 'Teléfono WhatsApp', 'tel')}<div className="two-fields">{field('opening_time', 'Abre', 'time')}{field('closing_time', 'Cierra', 'time')}</div><div className="two-fields">{field('delivery_fee', 'Costo delivery', 'number')}{field('minimum_order', 'Pedido mínimo', 'number')}</div>{field('table_count', 'Número de mesas', 'number')}<div className="manual-status"><div><strong>Estado manual</strong><span>{settings.manual_open ? 'El local se muestra abierto' : 'El local se muestra cerrado'}</span></div><button className={`switch ${settings.manual_open ? 'on' : ''}`} onClick={() => onSave({ manual_open: !settings.manual_open })}><span /></button></div><label>Contraseña de administración<input type="password" value={settings.admin_password} onChange={(event) => onSave({ admin_password: event.target.value })} placeholder="Deja vacío para no cambiarla" /></label></div></section>;
}

function PaymentsSection({ payments, newPayment, setNewPayment, onAdd, onUpdate, onDelete }: { payments: PaymentMethod[]; newPayment: string; setNewPayment: (value: string) => void; onAdd: () => void; onUpdate: (payment: PaymentMethod, patch: Partial<PaymentMethod>) => void; onDelete: (payment: PaymentMethod) => void }) {
  return <section className="admin-section"><div className="admin-copy"><p className="eyebrow">Cobros simples</p><h2>Formas de pago</h2><p>Lo que el cliente puede marcar al confirmar su pedido.</p></div><div className="add-row"><input value={newPayment} onChange={(event) => setNewPayment(event.target.value)} placeholder="Ej: Yape, Plin, Transferencia..." /><button className="primary-button" onClick={onAdd}>+ Agregar</button></div><div className="settings-list">{payments.map((payment) => <div className="payment-row" key={payment.id}><WalletCards size={21} /><input value={payment.name} onChange={(event) => onUpdate(payment, { name: event.target.value })} /><button className={`visibility-button ${payment.is_visible ? 'visible' : ''}`} onClick={() => onUpdate(payment, { is_visible: !payment.is_visible })}>{payment.is_visible ? 'Disponible' : 'Oculta'}</button><button className="danger-icon" onClick={() => onDelete(payment)}><Trash2 size={18} /></button></div>)}</div></section>;
}

function QrSection({ settings, qrImages, onQrImages, onShowToast }: { settings: StoreSettings; qrImages: Record<string, string>; onQrImages: (value: Record<string, string>) => void; onShowToast: (message: string) => void }) {
  const links = useMemo(() => [{ key: 'general', label: 'CARTA GENERAL', url: window.location.origin }, ...Array.from({ length: settings.table_count }, (_, index) => ({ key: String(index + 1), label: `MESA ${index + 1}`, url: `${window.location.origin}?mesa=${index + 1}` }))], [settings.table_count]);
  useEffect(() => { let active = true; void Promise.all(links.map(async (item) => [item.key, await QRCode.toDataURL(item.url, { width: 180, margin: 1, color: { dark: '#183D30', light: '#ffffff' } })] as const)).then((entries) => { if (active) onQrImages(Object.fromEntries(entries)); }); return () => { active = false; }; }, [links, onQrImages]);
  function download(key: string, label: string) { const link = document.createElement('a'); link.href = qrImages[key]; link.download = `coco-rico-${label.toLowerCase().replace(' ', '-')}.png`; link.click(); }
  function printAll() { window.print(); }
  return <section className="admin-section"><div className="admin-copy"><p className="eyebrow">Siempre a mano</p><h2>QR de la carta</h2><p>Un QR por mesa: el cliente escanea y su pedido llega con la mesa ya puesta.</p></div><div className="general-link"><QrCode size={22} /><div><small>Link de carta general</small><strong>{window.location.origin}</strong></div><button onClick={() => { void navigator.clipboard.writeText(window.location.origin); onShowToast('Link copiado'); }}><Copy size={18} /></button></div><div className="qr-grid">{links.map((item) => <article className="qr-card" key={item.key}>{qrImages[item.key] ? <img src={qrImages[item.key]} alt={`QR ${item.label}`} /> : <div className="qr-loading"><LoaderCircle className="spin" /></div>}<strong>{item.label}</strong><div><button className="secondary-button tiny-button" onClick={() => download(item.key, item.label)}><Download size={15} />PNG</button><button className="icon-button outlined" onClick={() => { void navigator.clipboard.writeText(item.url); onShowToast('Link copiado'); }}><Copy size={17} /></button></div></article>)}</div><button className="primary-button full-button" onClick={printAll}><Receipt size={19} />IMPRIMIR TODOS</button></section>;
}

function ProductEditor({ product, form, setForm, categories, onClose, onSave }: { product: Product | null; form: { name: string; price: string; category_id: string; description: string; image_url: string; is_available: boolean }; setForm: (value: { name: string; price: string; category_id: string; description: string; image_url: string; is_available: boolean }) => void; categories: Category[]; onClose: () => void; onSave: () => void }) {
  return <div className="overlay"><div className="bottom-sheet editor-sheet"><div className="sheet-heading"><div><p className="eyebrow">Carta editable</p><h2>{product ? 'Editar plato' : 'Nuevo plato'}</h2></div><button className="sheet-close static" onClick={onClose}><X size={22} /></button></div><div className="form-stack"><label>Nombre<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label><div className="two-fields"><label>Precio<input type="number" min="0" step="0.5" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} /></label><label>Categoría<select value={form.category_id} onChange={(event) => setForm({ ...form, category_id: event.target.value })}>{categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label></div><label>Descripción<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label><label>Foto por URL (opcional)<input value={form.image_url} onChange={(event) => setForm({ ...form, image_url: event.target.value })} placeholder="https://..." /></label><div className="manual-status"><div><strong>Disponible</strong><span>Se puede agregar desde la carta</span></div><button className={`switch ${form.is_available ? 'on' : ''}`} onClick={() => setForm({ ...form, is_available: !form.is_available })}><span /></button></div><button className="primary-button full-button" onClick={onSave}>GUARDAR PLATO <Check size={20} /></button></div></div></div>;
}

function NewOrderAlert({ order, onView, onMute }: { order: Order; onView: () => void; onMute: () => void }) {
  return <div className="overlay alert-overlay"><div className="new-order-modal"><div className="alarm-ring"><Bell size={38} /></div><p className="eyebrow">Pedido nuevo</p><h2>¡NUEVO PEDIDO!</h2><strong>{orderCode(order.order_number)}</strong><span>{order.customer_name} · {currency(order.total)}</span><button className="primary-button full-button" onClick={onView}>VER PEDIDO <ArrowRight size={20} /></button><button className="mute-button" onClick={onMute}>Silenciar alarma</button></div></div>;
}

export default App;

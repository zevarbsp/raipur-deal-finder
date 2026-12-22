import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ChevronRight, MapPin, Minus, Plus, Search, ShoppingBag, Store, Package, ShoppingBasket } from "lucide-react";
import { toast } from "sonner";
import { commerce, errorMessage, money, subtotal, total, CATEGORY_OPTIONS, type CatalogProduct, type Line } from "@/lib/commerce";
import { OrderCard } from "./OrderCard";
import { useSessionUser } from "@/hooks/use-session-user";
import { useLocation } from "@/hooks/use-location";

type Tab = "shop" | "cart" | "orders";
const CART_KEY = "raipur-commerce-cart-v1";
const CATS: Record<string, string> = {
 "Grocery & essentials":"🛒","Fruits & vegetables":"🥕","Dairy & bakery":"🥛","Food & snacks":"🍪",
 "Fashion & footwear":"👕","Jewellery & accessories":"💍","Electronics":"📱","Beauty & personal care":"🧴",
 "Home & kitchen":"🍳","Furniture & decor":"🛋️","Books & stationery":"📚","Sports & fitness":"🏏","Toys & gifts":"🎁",
 "Pet supplies":"🐾","Other":"📦",
};
const btn = "rounded-xl border border-border px-3 py-2 font-semibold text-sm disabled:opacity-50";
const input = "w-full rounded-xl border border-border bg-background px-3 py-3 text-sm";
const primary = "rounded-xl bg-[#135b51] px-4 py-3 text-sm font-bold text-white disabled:opacity-50";
function readCart(): { lines: Line[]; request: string | null } {
  try {
    const raw = JSON.parse(localStorage.getItem(CART_KEY) || "{}");
    const lines = Array.isArray(raw.lines) ? raw.lines.filter((l: Line) =>
      l?.product?.id && l.product.merchant_id && Number.isInteger(l.quantity) && l.quantity > 0 && l.quantity <= 99 &&
      Number.isInteger(l.product.price_paise) && l.product.price_paise > 0 && Array.isArray(l.product.delivery_area_ids)) : [];
    const sameShop = lines.every((l: Line) => l.product.merchant_id === lines[0]?.product.merchant_id);
    return { lines: sameShop ? lines.slice(0, 30) : [], request: typeof raw.request === "string" ? raw.request : null };
  } catch { return { lines: [], request: null }; }
}
export function CommerceMarketplace({ initialTab = "shop" }: { initialTab?: Tab }) {
  const [tab,setTab] = useState<Tab>(initialTab);
  const [area,setArea] = useState("");
  const [category,setCategory] = useState("");
  const [search,setSearch] = useState("");
  const [query,setQuery] = useState("");
  const [page,setPage] = useState(0);
  const [cart,setCart] = useState<Line[]>([]);
  const [request,setRequest] = useState<string|null>(null);
  const [hydrated,setHydrated] = useState(false);
  const [busy,setBusy] = useState(false);
  const submitting = useRef(false);
  const [name,setName] = useState("");
  const [phone,setPhone] = useState("");
  const [address,setAddress] = useState("");
  const session = useSessionUser();
  const { location } = useLocation();
  useEffect(() => { setTab(initialTab); }, [initialTab]);
  useEffect(() => { const stored=readCart(); setCart(stored.lines); setRequest(stored.request); setHydrated(true); }, []);
  useEffect(() => { if(hydrated) { try { localStorage.setItem(CART_KEY, JSON.stringify({lines:cart,request})); } catch { /* cart remains available in memory */ } } }, [cart,request,hydrated]);
  useEffect(() => { const t=window.setTimeout(()=>{setQuery(search.trim());setPage(0)},250);return()=>window.clearTimeout(t); },[search]);
  const areas = useQuery({queryKey:["commerce","areas"],queryFn:()=>commerce("commerce_areas",{}),staleTime:300000});
  useEffect(() => {
    if (!area && location.area && areas.data) {
      const match = areas.data.find(a=>a.name.toLowerCase()===location.area?.toLowerCase());
      if(match) setArea(match.id);
    }
  }, [areas.data,area,location.area]);
  const products = useQuery({
    queryKey:["commerce","catalog",area,category,query,page],
    queryFn:()=>commerce("commerce_catalog",{p_area:area||null,p_category:category,p_search:query,p_offset:page*60}),
    enabled:tab==="shop",
  });
  const orders = useQuery({
    queryKey:["commerce","customer-orders",session.user?.id],
    queryFn:()=>commerce("commerce_orders_for",{p_merchant:null}),
    enabled:tab==="orders"&&!!session.user,refetchInterval:tab==="orders"?15000:false,
  });
  const count = useMemo(()=>cart.reduce((n,l)=>n+l.quantity,0),[cart]);
  const store = cart[0]?.product;
  const isServiceable = !!store && !!area && store.delivery_area_ids.includes(area);
  function add(product: CatalogProduct, delta: number) {
    if(!hydrated||busy)return;
    if(cart.length && store?.merchant_id!==product.merchant_id){toast.error("One store per order. Checkout or empty your cart first.");return;}
    const current = cart.find(l=>l.product.id===product.id);
    const next=(current?.quantity??0)+delta;
    if(next>Math.min(product.stock,99)){toast.error("Available stock limit reached.");return;}
    if(!current && cart.length>=30){toast.error("Maximum 30 different products per order.");return;}
    setCart(old=>next<1?old.filter(l=>l.product.id!==product.id):current?old.map(l=>l.product.id===product.id?{product,quantity:next}:l):[...old,{product,quantity:next}]);
    setRequest(null);
  }
  async function checkout(e: FormEvent) {
    e.preventDefault();
    if(submitting.current||busy||!store||!session.user||!isServiceable)return;
    submitting.current=true;setBusy(true);
    const id=request || crypto.randomUUID();
    setRequest(id);
    try {
      try { localStorage.setItem(CART_KEY,JSON.stringify({lines:cart,request:id})); } catch { /* request ID is still held in memory */ }
      const result=await commerce("commerce_checkout",{p_request:id,p_merchant:store.merchant_id,p_area:area,
        p_name:name,p_phone:phone,p_address:address,p_items:cart.map(l=>({id:l.product.id,quantity:l.quantity,price_paise:l.product.price_paise})),p_expected_total:total(cart)});
      setCart([]);setRequest(null);setAddress("");setPhone("");setName("");setTab("orders");
      toast.success("Order placed · "+result.slice(0,8));void orders.refetch();
    } catch(err){toast.error(errorMessage(err));}
    finally{submitting.current=false;setBusy(false);}
  }
  const selectArea = (id:string) => {setArea(id);setPage(0);};
  return <div className="min-h-dvh bg-[#f7f8f4] text-[#182b26] pb-28">
    <header className="sticky top-0 z-30 border-b border-[#dce6e0] bg-[#f7f8f4]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <Link to="/" aria-label="Back to city guide" className="grid size-10 shrink-0 place-items-center rounded-xl border border-[#dce6e0]"><ArrowLeft size={19}/></Link>
        <div className="min-w-0 flex-1"><p className="font-extrabold tracking-tight text-lg">Raipur<span className="text-[#c66d30]"> Deal</span></p>
          <div className="flex items-center text-xs font-medium text-[#42635c]"><MapPin size={13}/><select aria-label="Delivery area" value={area} disabled={busy} onChange={e=>selectArea(e.target.value)} className="min-w-0 max-w-full bg-transparent px-1 py-1">
            <option value="">Choose delivery area</option>{areas.data?.map(a=><option key={a.id} value={a.id}>{a.name}, Raipur</option>)}</select></div></div>
        <button className="relative rounded-xl bg-[#135b51] px-3 py-2.5 font-semibold text-white" onClick={()=>setTab("cart")} aria-label={count+" items in cart"}><ShoppingBag size={20}/>{count>0&&<span className="absolute -top-2 -right-2 rounded-full bg-[#c66d30] px-1.5 text-xs text-white">{count}</span>}</button>
      </div>
      <div className="mx-auto flex max-w-6xl gap-1 px-4 pb-3">
        {([["shop","Shop",ShoppingBasket],["cart","Cart",ShoppingBag],["orders","Orders",Package]] as const).map(([id,label,Icon])=><button key={id} disabled={busy} onClick={()=>setTab(id)} className={"flex flex-1 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-sm font-bold "+(tab===id?"bg-[#d7e9df] text-[#135b51]":"text-[#52706a")}><Icon size={16}/>{label}{id==="cart"&&count>0?" ("+count+")":""}</button>)}
      </div>
    </header>
    <main className="mx-auto max-w-6xl px-4 py-5">
      {areas.isError&&<p role="alert" className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm">Delivery areas could not load. <button className="underline" onClick={()=>void areas.refetch()}>Retry</button></p>}
      {tab==="shop"&&<>
        <div className="relative mb-4 flex items-center gap-2 rounded-2xl border border-[#dce6e0] bg-white px-4">
          <Search size={20} className="shrink-0 text-[#52706a]"/><input aria-label="Search products or stores" className="w-full bg-transparent py-3.5 text-sm outline-none" value={search} maxLength={100} onChange={e=>setSearch(e.target.value)} placeholder="Search products, shops and categories"/>
        </div>
        <section className="mb-6 overflow-hidden rounded-3xl bg-[#135b51] px-5 py-6 text-white sm:px-8 sm:py-8">
          <p className="mb-2 font-semibold text-[#bce4d7] text-sm">SHOP YOUR CITY</p><h1 className="max-w-md text-3xl font-extrabold tracking-tight leading-tight sm:text-4xl">Raipur ki dukaan,<br/>ab aapke phone par.</h1>
          <p className="mt-3 max-w-md text-sm text-[#d6e9e4]">Order essentials and more from local shops that deliver to your area.</p>
          <Link to="/vendor/onboarding" className="mt-4 inline-flex items-center gap-1 rounded-xl bg-white px-4 py-2 text-sm font-bold text-[#135b51]">Join as a shop <ChevronRight size={16}/></Link>
        </section>
        <h2 className="mb-3 text-lg font-extrabold">Shop by category</h2>
        <div className="mb-6 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8">
          {["",...CATEGORY_OPTIONS].map(cat=><button key={cat} onClick={()=>{setCategory(cat);setPage(0)}} className={"flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl border px-2 py-3 text-center text-xs font-semibold "+(category===cat?"border-[#135b51] bg-[#d7e9df]":"border-[#dce6e0] bg-white")}><span aria-hidden className="text-2xl">{cat?CATS[cat]:"🛍️"}</span>{cat||"All products"}</button>)}
        </div>
        <div className="mb-3 flex items-center justify-between gap-2"><h2 className="text-lg font-extrabold">{category||"Available products"}</h2><Link to="/directory" className="flex items-center gap-1 text-xs font-bold text-[#135b51]"><Store size={15}/> All businesses</Link></div>
        {products.isLoading?<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[1,2,3,4].map(x=><div key={x} className="h-56 animate-pulse rounded-2xl bg-[#e3e9e2]"/>)}</div>:products.isError?<div role="alert" className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm"><p className="font-bold">Shopping is temporarily unavailable.</p><p>Browse the existing shops and offers while the catalog is being connected.</p><button className="mt-2 underline" onClick={()=>void products.refetch()}>Retry</button></div>:!(products.data?.length)?<div className="rounded-2xl border border-[#dce6e0] bg-white p-7 text-center"><ShoppingBasket className="mx-auto mb-3" size={32}/><p className="font-bold">No products available yet</p><p className="mt-2 text-sm text-[#52706a]">We only show stock listed by approved shops. Try a different area or category.</p><Link to="/directory" className="mt-4 inline-block font-bold text-[#135b51] underline">Browse local shops</Link></div>:
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{products.data.map(p=><article key={p.id} className="flex min-w-0 flex-col rounded-2xl border border-[#dce6e0] bg-white p-3 shadow-sm">
            <div className="mb-3 flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-[#f0f4ed]">{p.image_url?<img src={p.image_url} alt={p.name} loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-contain" onError={e=>{e.currentTarget.style.display="none"}}/>:<Package size={36} className="text-[#80a599]"/>}</div>
            <h3 className="line-clamp-2 text-sm font-bold leading-tight">{p.name}</h3><p className="mt-1 text-xs text-[#52706a]">{p.unit}</p><p className="mt-1 truncate text-xs font-medium text-[#52706a]">{p.merchant_name}</p>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3"><div><p className="text-sm font-extrabold">{money(p.price_paise)}</p>{p.mrp_paise&&p.mrp_paise>p.price_paise&&<del className="text-xs text-[#52706a]">{money(p.mrp_paise)}</del>}</div>
            <button disabled={!hydrated} onClick={()=>add(p,1)} className="rounded-lg border border-[#135b51] bg-[#e9f5ed] px-3 py-1.5 text-xs font-bold text-[#135b51]">ADD {cart.find(l=>l.product.id===p.id)?.quantity||""} +</button></div>
          </article>)}</div>}
        {(page>0||products.data?.length===60)&&<div className="mt-4 flex justify-center gap-2"><button className={btn} disabled={page===0} onClick={()=>setPage(p=>p-1)}>Previous</button><button className={btn} disabled={products.data?.length!==60} onClick={()=>setPage(p=>p+1)}>Next</button></div>}
        <div className="mt-7 flex flex-wrap gap-3 text-sm text-[#135b51]"><Link to="/marketplace" search={{tab:"listings"}} className="font-bold underline">Browse existing product listings</Link><Link to="/deals" className="font-bold underline">Explore deals</Link><Link to="/services" className="font-bold underline">Book services</Link><Link to="/restaurants" className="font-bold underline">Restaurants</Link></div>
      </>}
      {tab==="cart"&&<section className="mx-auto max-w-lg space-y-4"><h1 className="text-2xl font-extrabold">Your cart</h1>
        {!cart.length?<div className="rounded-2xl border border-[#dce6e0] bg-white p-8 text-center"><ShoppingBag className="mx-auto mb-3" size={36}/><p>Your cart is empty.</p><button className={primary+" mt-4"} onClick={()=>setTab("shop")}>Explore products</button></div>:<>
          <div className="rounded-2xl border border-[#dce6e0] bg-white p-4"><p className="font-bold">{store?.merchant_name}</p><p className="mb-4 text-xs text-[#52706a]">One delivery from this shop</p>{cart.map(({product:p,quantity:q})=><div key={p.id} className="flex items-center justify-between gap-2 border-t border-[#dce6e0] py-3"><div className="min-w-0 flex-1"><p className="text-sm font-bold">{p.name}</p><p className="text-xs text-[#52706a]">{p.unit} · {money(p.price_paise*q)}</p></div><div className="flex shrink-0 items-center rounded-lg border border-[#135b51]"><button className="p-2" disabled={busy} aria-label={"Remove one "+p.name} onClick={()=>add(p,-1)}><Minus size={16}/></button><span className="px-1 text-sm font-bold">{q}</span><button className="p-2" disabled={busy} aria-label={"Add one "+p.name} onClick={()=>add(p,1)}><Plus size={16}/></button></div></div>)}
          <div className="space-y-2 border-t border-[#dce6e0] pt-3 text-sm"><p className="flex justify-between">Subtotal <span>{money(subtotal(cart))}</span></p><p className="flex justify-between">Delivery fee <span>{money(store?.delivery_fee_paise??0)}</span></p><p className="flex justify-between text-base font-extrabold">Total <span>{money(total(cart))}</span></p></div></div>
          {!isServiceable&&<p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm">Choose a supported delivery area in the header. This shop may not deliver to every part of Raipur.</p>}
          {session.loading?<p>Checking sign in…</p>:!session.user?<Link to="/auth" search={{redirect:"/marketplace?tab=cart"}} className={primary+" block text-center"}>Sign in to checkout</Link>:<form onSubmit={checkout} className="space-y-3 rounded-2xl border border-[#dce6e0] bg-white p-4"><h2 className="font-bold">Delivery details</h2>
            <label className="block text-sm">Full name<input className={input+" mt-1"} required minLength={2} maxLength={100} value={name} onChange={e=>setName(e.target.value)}/></label>
            <label className="block text-sm">Mobile number<input className={input+" mt-1"} required type="tel" pattern="[6-9][0-9]{9}" maxLength={10} value={phone} onChange={e=>setPhone(e.target.value)}/></label>
            <label className="block text-sm">Complete address and landmark<textarea className={input+" mt-1"} required minLength={10} maxLength={500} value={address} onChange={e=>setAddress(e.target.value)}/></label>
            <div className="rounded-xl bg-[#e9f5ed] p-3 text-sm font-semibold text-[#135b51]">Cash on Delivery · Pay when your order arrives</div>
            <p className="text-xs text-[#52706a]">The shop will confirm availability and delivery timing. Order details are shared with the fulfilling shop.</p>
            <button className={primary+" w-full"} disabled={busy||!isServiceable||!hydrated}>{busy?"Placing order…":"Place COD order · "+money(total(cart))}</button>
            {request&&<p className="text-xs text-[#52706a]">If a previous request timed out, check Orders before changing your cart or retrying.</p>}
          </form>}
          <button disabled={busy} className={btn+" w-full"} onClick={()=>{if(window.confirm("Empty your cart?")){setCart([]);setRequest(null)}}}>Empty cart</button>
        </>}
      </section>}
      {tab==="orders"&&<section className="mx-auto max-w-lg space-y-3"><div className="flex items-center justify-between"><h1 className="text-2xl font-extrabold">My orders</h1>{session.user&&<button className={btn} onClick={()=>void orders.refetch()}>Refresh</button>}</div>
        {session.loading?<p>Loading…</p>:!session.user?<Link to="/auth" search={{redirect:"/marketplace?tab=orders"}} className={primary+" block text-center"}>Sign in to view orders</Link>:orders.isError?<p role="alert">Could not load your orders. Try refreshing.</p>:orders.isLoading?<p>Loading orders…</p>:!orders.data?.length?<p className="rounded-2xl bg-white p-6 text-center">No orders yet.</p>:orders.data.map(o=><OrderCard key={o.id} order={o} refresh={()=>void orders.refetch()}/>)}
      </section>}
    </main>
    {tab==="shop"&&cart.length>0&&<div className="fixed bottom-5 inset-x-4 z-40 mx-auto max-w-lg"><button onClick={()=>setTab("cart")} className={primary+" flex w-full items-center justify-between gap-2 shadow-xl"}><span>{count} items · {money(subtotal(cart))}</span><span className="flex items-center gap-1">View cart <ChevronRight size={18}/></span></button></div>}
  </div>;
}

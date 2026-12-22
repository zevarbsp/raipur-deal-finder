import { useEffect, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Package, Store as StoreIcon } from "lucide-react";
import { toast } from "sonner";
import { useSessionUser } from "@/hooks/use-session-user";
import { commerce, CATEGORY_OPTIONS, errorMessage, money, type ManagedProduct, type Store } from "@/lib/commerce";
import { OrderCard } from "./OrderCard";

const input = "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm";
const button = "rounded-xl bg-foreground px-4 py-2.5 text-sm font-bold text-background disabled:opacity-50";
type Draft = { id: string | null; revision: number | null; name: string; category: string; unit: string; image: string; price: string; mrp: string; stock: string; active: boolean };
const emptyDraft = (): Draft => ({id:null,revision:null,name:"",category:CATEGORY_OPTIONS[0],unit:"",image:"",price:"",mrp:"",stock:"0",active:true});
const toPaise = (n: string) => Math.round(Number(n)*100);
export function CommerceSellerPanel() {
  const session = useSessionUser();
  const client = useQueryClient();
  const [selected,setSelected] = useState("");
  const [enabled,setEnabled] = useState(false);
  const [fee,setFee] = useState("0");
  const [areaIds,setAreaIds] = useState<string[]>([]);
  const [draft,setDraft] = useState<Draft>(emptyDraft);
  const [busy,setBusy] = useState(false);
  const stores = useQuery({queryKey:["commerce","manage-stores",session.user?.id],queryFn:()=>commerce("commerce_manage_stores",{}),enabled:!!session.user});
  const areas = useQuery({queryKey:["commerce","areas"],queryFn:()=>commerce("commerce_areas",{}),enabled:!!session.user});
  const store = stores.data?.find(s=>s.id===selected);
  useEffect(()=> {if(stores.data?.length&&!stores.data.some(s=>s.id===selected))setSelected(stores.data[0].id);},[stores.data,selected]);
  useEffect(()=> {if(store){setEnabled(store.enabled);setFee(String(store.delivery_fee_paise/100));setAreaIds(store.delivery_area_ids);setDraft(emptyDraft());}},[store?.id,store?.enabled,store?.delivery_fee_paise,store?.delivery_area_ids?.join(",")]);
  const products = useQuery({queryKey:["commerce","manage-products",session.user?.id,selected],queryFn:()=>commerce("commerce_manage_products",{p_merchant:selected}),enabled:!!store&&!!session.user});
  const orders = useQuery({queryKey:["commerce","merchant-orders",session.user?.id,selected],queryFn:()=>commerce("commerce_orders_for",{p_merchant:selected}),enabled:!!store&&!!session.user,refetchInterval:15000});
  const refresh = () => {void client.invalidateQueries({queryKey:["commerce"]});};
  async function saveStore(e: FormEvent) {
    e.preventDefault();if(!store||busy)return;setBusy(true);
    try {await commerce("commerce_save_store",{p_merchant:store.id,p_enabled:enabled,p_fee:toPaise(fee),p_areas:areaIds});toast.success("Delivery settings saved.");refresh();}
    catch(err){toast.error(errorMessage(err));}finally{setBusy(false);}
  }
  async function saveProduct(e: FormEvent) {
    e.preventDefault();if(!store||busy)return;setBusy(true);
    try {
      await commerce("commerce_save_product",{p_merchant:store.id,p_id:draft.id,p_revision:draft.revision,p_name:draft.name,
        p_category:draft.category,p_unit:draft.unit,p_image:draft.image||null,p_price:toPaise(draft.price),p_mrp:draft.mrp?toPaise(draft.mrp):null,p_stock:Number(draft.stock),p_active:draft.active});
      setDraft(emptyDraft());toast.success("Product saved.");refresh();
    }catch(err){toast.error(errorMessage(err));}finally{setBusy(false);}
  }
  function edit(p: ManagedProduct) {setDraft({id:p.id,revision:p.revision,name:p.name,category:p.category,unit:p.unit,image:p.image_url||"",price:String(p.price_paise/100),mrp:p.mrp_paise==null?"":String(p.mrp_paise/100),stock:String(p.stock),active:p.active});}
  const change = <K extends keyof Draft>(key: K, value: Draft[K])=>setDraft(d=>({...d,[key]:value}));
  return <section className="mt-8 space-y-4">
    <div><h2 className="flex items-center gap-2 text-xl font-bold"><StoreIcon size={22}/> Online shopping</h2><p className="mt-1 text-sm text-muted-foreground">Manage your store's real inventory, delivery areas and COD orders.</p></div>
    {stores.isLoading||session.loading?<p className="text-sm">Loading stores…</p>:stores.isError?<div className="rounded-2xl border border-border p-4 text-sm" role="alert">Shopping module is unavailable. <button className="underline" onClick={()=>void stores.refetch()}>Retry</button></div>:!stores.data?.length?<div className="rounded-2xl border border-border p-4 text-sm">An approved, published Raipur shop with an assigned owner is required. <Link to="/vendor/onboarding" className="underline font-semibold">Register a business</Link>.</div>:<>
      <label className="block text-sm font-semibold">Choose store<select className={input+" mt-1"} disabled={busy} value={selected} onChange={e=>setSelected(e.target.value)}>{stores.data.map((s: Store)=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
      {store&&<>
        <form onSubmit={saveStore} className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <h3 className="font-bold">Delivery settings</h3>
          <label className="flex gap-2 text-sm"><input type="checkbox" checked={enabled} onChange={e=>setEnabled(e.target.checked)}/> Accept online COD orders</label>
          <label className="block text-sm">Delivery fee (₹)<input className={input+" mt-1"} required type="number" min="0" max="1000" step=".01" value={fee} onChange={e=>setFee(e.target.value)}/></label>
          <fieldset className="space-y-2"><legend className="text-sm font-semibold">Areas you can deliver to</legend>{areas.isError?<p className="text-sm text-destructive">Could not load areas.</p>:areas.data?.length?<div className="grid max-h-44 grid-cols-1 gap-2 overflow-auto sm:grid-cols-2">{areas.data.map(a=><label key={a.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={areaIds.includes(a.id)} onChange={e=>setAreaIds(ids=>e.target.checked?[...ids,a.id]:ids.filter(i=>i!==a.id))}/>{a.name}</label>)}</div>:<p className="text-sm text-muted-foreground">No areas available yet.</p>}</fieldset>
          <button disabled={busy||areas.isError||(enabled&&!areaIds.length)} className={button+" w-full"}>Save delivery settings</button>
        </form>
        <form onSubmit={saveProduct} className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <h3 className="font-bold">{draft.id?"Edit product":"Add a product"}</h3>
          <label className="block text-sm">Product name<input className={input+" mt-1"} required minLength={2} maxLength={120} value={draft.name} onChange={e=>change("name",e.target.value)}/></label>
          <label className="block text-sm">Category<select className={input+" mt-1"} value={draft.category} onChange={e=>change("category",e.target.value)}>{CATEGORY_OPTIONS.map(c=><option key={c}>{c}</option>)}</select></label>
          <label className="block text-sm">Unit / size<input className={input+" mt-1"} required maxLength={60} placeholder="e.g. 500 g, 1 piece" value={draft.unit} onChange={e=>change("unit",e.target.value)}/></label>
          <label className="block text-sm">Product photo URL (HTTPS)<input type="url" className={input+" mt-1"} maxLength={2048} value={draft.image} onChange={e=>change("image",e.target.value)}/></label>
          <div className="grid grid-cols-2 gap-2"><label className="block text-sm">Price (₹)<input className={input+" mt-1"} required type="number" min=".01" max="1000000" step=".01" value={draft.price} onChange={e=>change("price",e.target.value)}/></label>
          <label className="block text-sm">MRP (₹, optional)<input className={input+" mt-1"} type="number" min={draft.price||".01"} max="1000000" step=".01" value={draft.mrp} onChange={e=>change("mrp",e.target.value)}/></label></div>
          <label className="block text-sm">Available stock<input className={input+" mt-1"} required type="number" min="0" max="100000" step="1" value={draft.stock} onChange={e=>change("stock",e.target.value)}/></label>
          <label className="flex gap-2 text-sm"><input type="checkbox" checked={draft.active} onChange={e=>change("active",e.target.checked)}/> Product available online</label>
          <button disabled={busy} className={button+" w-full"}>{draft.id?"Save product":"Add product"}</button>
          {draft.id&&<button type="button" className="w-full rounded-xl border border-border py-2 text-sm" onClick={()=>setDraft(emptyDraft())}>Cancel editing</button>}
        </form>
        <div className="space-y-2"><div className="flex items-center justify-between"><h3 className="font-bold">Inventory</h3><button className="text-sm underline" onClick={()=>void products.refetch()}>Refresh</button></div>
          {products.isError?<p role="alert" className="text-sm">Could not load inventory.</p>:products.isLoading?<p>Loading inventory…</p>:!products.data?.length?<p className="text-sm text-muted-foreground">No products listed yet.</p>:products.data.map(p=><div key={p.id} className="flex items-center gap-2 rounded-xl border border-border bg-card p-3 text-sm"><Package size={19}/><div className="min-w-0 flex-1"><p className="font-semibold break-words">{p.name}</p><p className="text-xs text-muted-foreground">{money(p.price_paise)} · {p.stock} in stock · {p.active?"Active":"Hidden"}</p></div><button disabled={busy} className="rounded-lg border border-border px-3 py-2" onClick={()=>edit(p)}>Edit</button></div>)}</div>
        <div className="space-y-2"><div className="flex items-center justify-between"><h3 className="font-bold">Incoming orders</h3><button className="text-sm underline" onClick={()=>void orders.refetch()}>Refresh</button></div>
          {orders.isError?<p role="alert" className="text-sm">Could not load orders.</p>:orders.isLoading?<p>Loading orders…</p>:!orders.data?.length?<p className="text-sm text-muted-foreground">No orders yet.</p>:orders.data.map(o=><OrderCard key={o.id} order={o} manage refresh={refresh}/>)}</div>
      </>}
    </>}
  </section>;
}

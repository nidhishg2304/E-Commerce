import React, { useState, useEffect } from 'react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user') || 'null'));
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [view, setView] = useState('catalog'); // 'catalog', 'cart', 'orders', 'admin'

  // Auth Form State
  const [isLogin, setIsLogin] = useState(true);
  const [authData, setAuthData] = useState({ name: '', email: '', password: '', role: 'user' });

  // Admin New Product State
  const [newProduct, setNewProduct] = useState({ name: '', price: '', description: '', category: '', imageUrl: '' });

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    if (token && view === 'orders') {
      fetchOrders();
    }
  }, [token, view]);

  const fetchProducts = async () => {
    try {
      const res = await fetch(`${API_BASE}/products`);
      const data = await res.json();
      if (res.ok) setProducts(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchOrders = async () => {
    const endpoint = user?.role === 'admin' ? '/orders/admin' : '/orders/my-orders';
    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setOrders(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    const endpoint = isLogin ? '/auth/login' : '/auth/register';
    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authData)
      });
      const data = await res.json();
      if (res.ok) {
        setToken(data.token);
        setUser(data.user);
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        setView('catalog');
      } else {
        alert(data.message);
      }
    } catch (err) {
      alert('Authentication failed.');
    }
  };

  const handleLogout = () => {
    setToken('');
    setUser(null);
    setCart([]);
    localStorage.clear();
    setView('catalog');
  };

  const addToCart = (product) => {
    const existing = cart.find(item => item.productId === product._id);
    if (existing) {
      setCart(cart.map(item => item.productId === product._id ? { ...item, quantity: item.quantity + 1 } : item));
    } else {
      setCart([...cart, { productId: product._id, name: product.name, price: product.price, quantity: 1 }]);
    }
  };

  const handleCheckout = async () => {
    if (!token) return alert('Please login to complete checkout.');
    const totalAmount = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

    try {
      const res = await fetch(`${API_BASE}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ items: cart, totalAmount })
      });
      if (res.ok) {
        alert('Order placed successfully!');
        setCart([]);
        setView('orders');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ ...newProduct, price: Number(newProduct.price) })
      });
      const data = await res.json();
      if (res.ok) {
        setProducts([data, ...products]);
        setNewProduct({ name: '', price: '', description: '', category: '', imageUrl: '' });
        alert('Product created successfully!');
      } else {
        alert(data.message);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const updateOrderStatus = async (orderId, status) => {
    try {
      const res = await fetch(`${API_BASE}/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        fetchOrders();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen p-6 max-w-7xl mx-auto">
      {/* Header / Navbar */}
      <nav className="flex justify-between items-center mb-8 border-b border-slate-800 pb-4">
        <h1 className="text-2xl font-bold text-indigo-400 cursor-pointer" onClick={() => setView('catalog')}>
          SHOP.NEXUS
        </h1>
        <div className="flex gap-4 items-center text-sm">
          <button onClick={() => setView('catalog')} className={`hover:text-indigo-400 ${view === 'catalog' ? 'text-indigo-400 font-bold' : ''}`}>Catalog</button>
          <button onClick={() => setView('cart')} className={`hover:text-indigo-400 ${view === 'cart' ? 'text-indigo-400 font-bold' : ''}`}>
            Cart ({cart.reduce((a, b) => a + b.quantity, 0)})
          </button>
          {token && (
            <button onClick={() => setView('orders')} className={`hover:text-indigo-400 ${view === 'orders' ? 'text-indigo-400 font-bold' : ''}`}>
              Orders
            </button>
          )}
          {user?.role === 'admin' && (
            <button onClick={() => setView('admin')} className={`hover:text-indigo-400 ${view === 'admin' ? 'text-indigo-400 font-bold' : ''}`}>
              Admin Panel
            </button>
          )}
          {token ? (
            <button onClick={handleLogout} className="bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded text-xs">
              Logout ({user?.name})
            </button>
          ) : (
            <button onClick={() => setView('auth')} className="bg-indigo-600 hover:bg-indigo-500 px-4 py-1.5 rounded text-xs font-medium">
              Login
            </button>
          )}
        </div>
      </nav>

      {/* Catalog View */}
      {view === 'catalog' && (
        <div className="grid md:grid-cols-3 gap-6">
          {products.map((p) => (
            <div key={p._id} className="bg-slate-800 p-5 rounded-xl border border-slate-700 flex flex-col justify-between">
              <div>
                {p.imageUrl && <img src={p.imageUrl} alt={p.name} className="w-full h-44 object-cover rounded-lg mb-4" />}
                <h3 className="text-xl font-bold mb-1">{p.name}</h3>
                <p className="text-slate-400 text-sm mb-4">{p.description}</p>
              </div>
              <div className="flex justify-between items-center border-t border-slate-700/50 pt-4">
                <span className="text-lg font-bold text-emerald-400">${p.price}</span>
                <button onClick={() => addToCart(p)} className="bg-indigo-600 hover:bg-indigo-500 px-4 py-2 rounded text-sm font-medium">
                  Add to Cart
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cart View */}
      {view === 'cart' && (
        <div className="max-w-2xl mx-auto bg-slate-800 p-6 rounded-xl border border-slate-700">
          <h2 className="text-xl font-bold mb-6">Shopping Cart</h2>
          {cart.length === 0 ? (
            <p className="text-slate-400 text-center py-8">Your cart is empty.</p>
          ) : (
            <div className="space-y-4">
              {cart.map((item) => (
                <div key={item.productId} className="flex justify-between items-center border-b border-slate-700 pb-3">
                  <div>
                    <h4 className="font-semibold">{item.name}</h4>
                    <span className="text-sm text-slate-400">${item.price} x {item.quantity}</span>
                  </div>
                  <span className="font-bold text-emerald-400">${item.price * item.quantity}</span>
                </div>
              ))}
              <div className="flex justify-between items-center pt-4 font-bold text-lg">
                <span>Total:</span>
                <span className="text-emerald-400">${cart.reduce((sum, item) => sum + item.price * item.quantity, 0)}</span>
              </div>
              <button onClick={handleCheckout} className="w-full bg-emerald-600 hover:bg-emerald-500 py-3 rounded font-bold mt-4">
                Checkout Now
              </button>
            </div>
          )}
        </div>
      )}

      {/* Orders View */}
      {view === 'orders' && (
        <div className="max-w-3xl mx-auto space-y-4">
          <h2 className="text-2xl font-bold mb-4">{user?.role === 'admin' ? 'All Customer Orders' : 'My Orders'}</h2>
          {orders.map((order) => (
            <div key={order._id} className="bg-slate-800 p-5 rounded-xl border border-slate-700 flex justify-between items-start">
              <div>
                <p className="text-xs text-slate-400 font-mono mb-2">Order ID: {order._id}</p>
                {user?.role === 'admin' && <p className="text-sm font-medium text-indigo-300">Customer: {order.userId?.name} ({order.userId?.email})</p>}
                <div className="text-sm text-slate-300 my-2">
                  {order.items.map((i, idx) => (
                    <div key={idx}>{i.name} x {i.quantity} (${i.price})</div>
                  ))}
                </div>
                <p className="font-bold text-emerald-400">Total: ${order.totalAmount}</p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className={`px-2.5 py-1 text-xs rounded-full font-bold ${
                  order.status === 'Delivered' ? 'bg-emerald-950 text-emerald-400' : 'bg-amber-950 text-amber-400'
                }`}>
                  {order.status}
                </span>
                {user?.role === 'admin' && (
                  <select
                    value={order.status}
                    onChange={(e) => updateOrderStatus(order._id, e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded text-xs p-1 mt-2 text-white"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Processing">Processing</option>
                    <option value="Shipped">Shipped</option>
                    <option value="Delivered">Delivered</option>
                  </select>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Admin View */}
      {view === 'admin' && user?.role === 'admin' && (
        <div className="max-w-xl mx-auto bg-slate-800 p-6 rounded-xl border border-slate-700">
          <h2 className="text-xl font-bold mb-6">Add New Product</h2>
          <form onSubmit={handleAddProduct} className="space-y-4">
            <div>
              <label className="block text-sm mb-1">Product Name</label>
              <input type="text" required value={newProduct.name} onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })} className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white" />
            </div>
            <div>
              <label className="block text-sm mb-1">Price ($)</label>
              <input type="number" required value={newProduct.price} onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })} className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white" />
            </div>
            <div>
              <label className="block text-sm mb-1">Description</label>
              <textarea required value={newProduct.description} onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })} className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white"></textarea>
            </div>
            <div>
              <label className="block text-sm mb-1">Image URL</label>
              <input type="text" value={newProduct.imageUrl} onChange={(e) => setNewProduct({ ...newProduct, imageUrl: e.target.value })} className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white" />
            </div>
            <button className="w-full bg-indigo-600 hover:bg-indigo-500 py-2.5 rounded font-medium">Create Product</button>
          </form>
        </div>
      )}

      {/* Auth View */}
      {view === 'auth' && (
        <div className="max-w-md mx-auto bg-slate-800 p-8 rounded-xl border border-slate-700">
          <h2 className="text-2xl font-bold text-center text-indigo-400 mb-6">{isLogin ? 'Login' : 'Create Account'}</h2>
          <form onSubmit={handleAuth} className="space-y-4">
            {!isLogin && (
              <>
                <div>
                  <label className="block text-sm mb-1">Name</label>
                  <input type="text" required value={authData.name} onChange={(e) => setAuthData({ ...authData, name: e.target.value })} className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white" />
                </div>
                <div>
                  <label className="block text-sm mb-1">Role</label>
                  <select value={authData.role} onChange={(e) => setAuthData({ ...authData, role: e.target.value })} className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white">
                    <option value="user">Customer</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </>
            )}
            <div>
              <label className="block text-sm mb-1">Email</label>
              <input type="email" required value={authData.email} onChange={(e) => setAuthData({ ...authData, email: e.target.value })} className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white" />
            </div>
            <div>
              <label className="block text-sm mb-1">Password</label>
              <input type="password" required value={authData.password} onChange={(e) => setAuthData({ ...authData, password: e.target.value })} className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white" />
            </div>
            <button className="w-full bg-indigo-600 hover:bg-indigo-500 py-2.5 rounded font-medium">{isLogin ? 'Login' : 'Sign Up'}</button>
          </form>
          <p className="text-center text-sm text-slate-400 mt-4">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button onClick={() => setIsLogin(!isLogin)} className="text-indigo-400 hover:underline">
              {isLogin ? 'Sign Up' : 'Login'}
            </button>
          </p>
        </div>
      )}
    </div>
  );
}

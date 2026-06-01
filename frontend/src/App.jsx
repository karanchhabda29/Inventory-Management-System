import { useEffect, useMemo, useState } from "react";
import { api } from "./api";

const tabs = ["Dashboard", "Products", "Customers", "Orders"];

const emptyProduct = { name: "", sku: "", price: "", quantity: "" };
const emptyCustomer = { full_name: "", email: "", phone: "" };

function currency(value) {
  if (Number.isNaN(Number(value))) {
    return "-";
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format(Number(value));
}

export default function App() {
  const [activeTab, setActiveTab] = useState("Dashboard");
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [orderDetails, setOrderDetails] = useState(null);
  const [productForm, setProductForm] = useState(emptyProduct);
  const [editingProductId, setEditingProductId] = useState(null);
  const [customerForm, setCustomerForm] = useState(emptyCustomer);
  const [orderItems, setOrderItems] = useState([{ product_id: "", quantity: 1 }]);
  const [orderCustomerId, setOrderCustomerId] = useState("");
  const [notice, setNotice] = useState(null);

  const lowStock = useMemo(
    () => products.filter((product) => product.quantity <= 5),
    [products]
  );

  useEffect(() => {
    Promise.all([api.getProducts(), api.getCustomers(), api.getOrders()])
      .then(([productData, customerData, orderData]) => {
        setProducts(productData);
        setCustomers(customerData);
        setOrders(orderData);
      })
      .catch((error) => {
        setNotice({ type: "error", message: error.message });
      });
  }, []);

  function refreshAll() {
    return Promise.all([api.getProducts(), api.getCustomers(), api.getOrders()])
      .then(([productData, customerData, orderData]) => {
        setProducts(productData);
        setCustomers(customerData);
        setOrders(orderData);
      });
  }

  function showMessage(message, type = "success") {
    setNotice({ type, message });
    window.setTimeout(() => setNotice(null), 3500);
  }

  async function handleProductSubmit(event) {
    event.preventDefault();
    try {
      const payload = {
        name: productForm.name.trim(),
        sku: productForm.sku.trim(),
        price: Number(productForm.price),
        quantity: Number(productForm.quantity)
      };

      if (!payload.name || !payload.sku) {
        showMessage("Name and SKU are required.", "error");
        return;
      }

      if (editingProductId) {
        await api.updateProduct(editingProductId, payload);
        showMessage("Product updated.");
      } else {
        await api.createProduct(payload);
        showMessage("Product added.");
      }

      setProductForm(emptyProduct);
      setEditingProductId(null);
      await refreshAll();
    } catch (error) {
      showMessage(error.message, "error");
    }
  }

  async function handleCustomerSubmit(event) {
    event.preventDefault();
    try {
      const payload = {
        full_name: customerForm.full_name.trim(),
        email: customerForm.email.trim(),
        phone: customerForm.phone.trim()
      };

      if (!payload.full_name || !payload.email) {
        showMessage("Name and email are required.", "error");
        return;
      }

      await api.createCustomer(payload);
      showMessage("Customer added.");
      setCustomerForm(emptyCustomer);
      await refreshAll();
    } catch (error) {
      showMessage(error.message, "error");
    }
  }

  async function handleDeleteProduct(id) {
    try {
      await api.deleteProduct(id);
      showMessage("Product deleted.");
      await refreshAll();
    } catch (error) {
      showMessage(error.message, "error");
    }
  }

  async function handleDeleteCustomer(id) {
    try {
      await api.deleteCustomer(id);
      showMessage("Customer deleted.");
      await refreshAll();
    } catch (error) {
      showMessage(error.message, "error");
    }
  }

  async function handleOrderSubmit(event) {
    event.preventDefault();
    try {
      const payload = {
        customer_id: Number(orderCustomerId),
        items: orderItems
          .filter((item) => item.product_id)
          .map((item) => ({
            product_id: Number(item.product_id),
            quantity: Number(item.quantity)
          }))
      };

      if (!payload.customer_id || payload.items.length === 0) {
        showMessage("Select a customer and at least one product.", "error");
        return;
      }

      const result = await api.createOrder(payload);
      showMessage(`Order #${result.order_id} created.`);
      setOrderItems([{ product_id: "", quantity: 1 }]);
      setOrderCustomerId("");
      await refreshAll();
    } catch (error) {
      showMessage(error.message, "error");
    }
  }

  async function handleDeleteOrder(id) {
    try {
      await api.deleteOrder(id);
      showMessage("Order deleted.");
      setOrderDetails(null);
      await refreshAll();
    } catch (error) {
      showMessage(error.message, "error");
    }
  }

  async function handleLoadOrder(id) {
    try {
      const data = await api.getOrder(id);
      setOrderDetails(data);
    } catch (error) {
      showMessage(error.message, "error");
    }
  }

  return (
    <div className="container">
      <section className="hero">
        <span className="badge">Inventory + Orders</span>
        <h1>Inventory and Order Management</h1>
        <p>
          Track products, customers, and orders in one place. Keep inventory
          levels accurate and ship faster with real-time totals.
        </p>
        <div className="banner">
          <div>
            <strong>{orders.length}</strong> total orders
          </div>
          <div>
            <strong>{products.length}</strong> products
          </div>
          <div>
            <strong>{customers.length}</strong> customers
          </div>
        </div>
      </section>

      {notice ? (
        <div className={`notice ${notice.type === "error" ? "error" : ""}`}>
          {notice.message}
        </div>
      ) : null}

      <nav className="nav">
        {tabs.map((tab) => (
          <button
            key={tab}
            className={tab === activeTab ? "active" : ""}
            onClick={() => setActiveTab(tab)}
            type="button"
          >
            {tab}
          </button>
        ))}
      </nav>

      {activeTab === "Dashboard" && (
        <div className="grid cols-3">
          <div className="card stat">
            <span className="tag">Inventory</span>
            <strong>{products.reduce((sum, p) => sum + p.quantity, 0)}</strong>
            <span>Total units in stock</span>
          </div>
          <div className="card stat">
            <span className="tag">Revenue</span>
            <strong>
              {currency(orders.reduce((sum, o) => sum + o.total_amount, 0))}
            </strong>
            <span>Total order value</span>
          </div>
          <div className="card stat">
            <span className="tag">Low Stock</span>
            <strong>{lowStock.length}</strong>
            <span>Products with 5 or fewer</span>
          </div>
          <div className="card">
            <h3>Low Stock Products</h3>
            <div className="list">
              {lowStock.length === 0 ? (
                <div className="notice">All products are well stocked.</div>
              ) : (
                lowStock.map((product) => (
                  <div className="list-item" key={product.id}>
                    <div>
                      <strong>{product.name}</strong>
                      <div>
                        <small>SKU {product.sku}</small>
                      </div>
                    </div>
                    <span className="tag">{product.quantity} left</span>
                  </div>
                ))
              )}
            </div>
          </div>
          <div className="card">
            <h3>Recent Orders</h3>
            <div className="list">
              {orders.length === 0 ? (
                <div className="notice">No orders yet.</div>
              ) : (
                orders.slice(0, 5).map((order) => (
                  <div className="list-item" key={order.id}>
                    <div>
                      <strong>Order #{order.id}</strong>
                      <div>
                        <small>Customer ID {order.customer_id}</small>
                      </div>
                    </div>
                    <span className="tag">{currency(order.total_amount)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "Products" && (
        <div className="grid cols-2">
          <section className="card">
            <h3>{editingProductId ? "Edit Product" : "Add Product"}</h3>
            <form className="form" onSubmit={handleProductSubmit}>
              <div>
                <label>Product name</label>
                <input
                  value={productForm.name}
                  onChange={(event) =>
                    setProductForm({ ...productForm, name: event.target.value })
                  }
                  placeholder="Premium Coffee Beans"
                />
              </div>
              <div>
                <label>SKU / Code</label>
                <input
                  value={productForm.sku}
                  onChange={(event) =>
                    setProductForm({ ...productForm, sku: event.target.value })
                  }
                  placeholder="COF-100"
                />
              </div>
              <div className="grid cols-2">
                <div>
                  <label>Price</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={productForm.price}
                    onChange={(event) =>
                      setProductForm({
                        ...productForm,
                        price: event.target.value
                      })
                    }
                    placeholder="15.00"
                  />
                </div>
                <div>
                  <label>Quantity</label>
                  <input
                    type="number"
                    min="0"
                    value={productForm.quantity}
                    onChange={(event) =>
                      setProductForm({
                        ...productForm,
                        quantity: event.target.value
                      })
                    }
                    placeholder="50"
                  />
                </div>
              </div>
              <div className="actions">
                <button className="primary" type="submit">
                  {editingProductId ? "Update" : "Add"}
                </button>
                {editingProductId ? (
                  <button
                    className="ghost"
                    type="button"
                    onClick={() => {
                      setEditingProductId(null);
                      setProductForm(emptyProduct);
                    }}
                  >
                    Cancel
                  </button>
                ) : null}
              </div>
            </form>
          </section>
          <section className="card">
            <h3>Products</h3>
            <div className="table">
              <div className="table-header">
                <span>Name</span>
                <span>SKU</span>
                <span>Price</span>
                <span>Qty</span>
                <span>Actions</span>
              </div>
              {products.map((product) => (
                <div className="table-row" key={product.id}>
                  <span>{product.name}</span>
                  <span className="tag">{product.sku}</span>
                  <span>{currency(product.price)}</span>
                  <span>{product.quantity}</span>
                  <span className="actions">
                    <button
                      className="ghost"
                      type="button"
                      onClick={() => {
                        setEditingProductId(product.id);
                        setProductForm({
                          name: product.name,
                          sku: product.sku,
                          price: product.price,
                          quantity: product.quantity
                        });
                      }}
                    >
                      Edit
                    </button>
                    <button
                      className="danger"
                      type="button"
                      onClick={() => handleDeleteProduct(product.id)}
                    >
                      Delete
                    </button>
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {activeTab === "Customers" && (
        <div className="grid cols-2">
          <section className="card">
            <h3>Add Customer</h3>
            <form className="form" onSubmit={handleCustomerSubmit}>
              <div>
                <label>Full name</label>
                <input
                  value={customerForm.full_name}
                  onChange={(event) =>
                    setCustomerForm({
                      ...customerForm,
                      full_name: event.target.value
                    })
                  }
                  placeholder="Ari Patel"
                />
              </div>
              <div>
                <label>Email</label>
                <input
                  type="email"
                  value={customerForm.email}
                  onChange={(event) =>
                    setCustomerForm({
                      ...customerForm,
                      email: event.target.value
                    })
                  }
                  placeholder="ari@email.com"
                />
              </div>
              <div>
                <label>Phone</label>
                <input
                  value={customerForm.phone}
                  onChange={(event) =>
                    setCustomerForm({
                      ...customerForm,
                      phone: event.target.value
                    })
                  }
                  placeholder="+1 555 991 234"
                />
              </div>
              <button className="primary" type="submit">
                Save customer
              </button>
            </form>
          </section>
          <section className="card">
            <h3>Customers</h3>
            <div className="list">
              {customers.map((customer) => (
                <div className="list-item" key={customer.id}>
                  <div>
                    <strong>{customer.full_name}</strong>
                    <div>
                      <small>{customer.email}</small>
                    </div>
                  </div>
                  <div className="actions">
                    <button
                      className="danger"
                      type="button"
                      onClick={() => handleDeleteCustomer(customer.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {activeTab === "Orders" && (
        <div className="grid cols-2">
          <section className="card">
            <h3>Create Order</h3>
            <form className="form" onSubmit={handleOrderSubmit}>
              <div>
                <label>Customer</label>
                <select
                  value={orderCustomerId}
                  onChange={(event) => setOrderCustomerId(event.target.value)}
                >
                  <option value="">Select customer</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.full_name}
                    </option>
                  ))}
                </select>
              </div>
              {orderItems.map((item, index) => (
                <div className="grid cols-2" key={`item-${index}`}>
                  <div>
                    <label>Product</label>
                    <select
                      value={item.product_id}
                      onChange={(event) => {
                        const next = [...orderItems];
                        next[index].product_id = event.target.value;
                        setOrderItems(next);
                      }}
                    >
                      <option value="">Select product</option>
                      {products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name} ({product.quantity} in stock)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label>Quantity</label>
                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(event) => {
                        const next = [...orderItems];
                        next[index].quantity = event.target.value;
                        setOrderItems(next);
                      }}
                    />
                  </div>
                </div>
              ))}
              <div className="actions">
                <button
                  className="ghost"
                  type="button"
                  onClick={() =>
                    setOrderItems([
                      ...orderItems,
                      { product_id: "", quantity: 1 }
                    ])
                  }
                >
                  Add item
                </button>
                <button className="primary" type="submit">
                  Create order
                </button>
              </div>
            </form>
          </section>
          <section className="card">
            <h3>Orders</h3>
            <div className="list">
              {orders.length === 0 ? (
                <div className="notice">No orders yet.</div>
              ) : (
                orders.map((order) => (
                  <div className="list-item" key={order.id}>
                    <div>
                      <strong>Order #{order.id}</strong>
                      <div>
                        <small>Customer ID {order.customer_id}</small>
                      </div>
                      <div>
                        <small>{currency(order.total_amount)}</small>
                      </div>
                    </div>
                    <div className="actions">
                      <button
                        className="ghost"
                        type="button"
                        onClick={() => handleLoadOrder(order.id)}
                      >
                        View
                      </button>
                      <button
                        className="danger"
                        type="button"
                        onClick={() => handleDeleteOrder(order.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {orderDetails ? (
              <div className="card" style={{ marginTop: "16px" }}>
                <h3>Order #{orderDetails.order.id} details</h3>
                <div className="list">
                  {orderDetails.items.map((item) => (
                    <div className="list-item" key={item.id}>
                      <div>
                        <strong>Product ID {item.product_id}</strong>
                        <div>
                          <small>Qty {item.quantity}</small>
                        </div>
                      </div>
                      <span className="tag">{currency(item.price)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </section>
        </div>
      )}
    </div>
  );
}

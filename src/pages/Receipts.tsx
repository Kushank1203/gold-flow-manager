import React, { useState } from 'react';
import { MainLayout } from '@/components/Layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Calendar, Printer, Search } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { printReceipt, generateRawMaterialsReceipt, generateFinishedProductReceipt, generateSalesReceipt } from '@/utils/printUtils';

// API functions
const fetchSales = async () => {
  const response = await fetch('http://localhost:5000/api/sales');
  if (!response.ok) throw new Error('Failed to fetch sales');
  return response.json();
};

const fetchFinishedProducts = async () => {
  const response = await fetch('http://localhost:5000/api/finished-products');
  if (!response.ok) throw new Error('Failed to fetch products');
  return response.json();
};

const fetchRawMaterials = async () => {
  const response = await fetch('http://localhost:5000/api/raw-materials');
  if (!response.ok) throw new Error('Failed to fetch materials');
  return response.json();
};

const fetchStaff = async () => {
  const response = await fetch('http://localhost:5000/api/staff');
  if (!response.ok) throw new Error('Failed to fetch staff');
  return response.json();
};

const Receipts = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [receiptType, setReceiptType] = useState('sale');
  
  // Raw Materials Receipt State
  const [selectedStaff, setSelectedStaff] = useState('');
  const [selectedMaterial, setSelectedMaterial] = useState('');
  const [materialQuantity, setMaterialQuantity] = useState('');
  const [materialNotes, setMaterialNotes] = useState('');
  
  // Finished Product Receipt State
  const [productStaff, setProductStaff] = useState('');
  const [selectedProduct, setSelectedProduct] = useState('');
  const [productMaterial, setProductMaterial] = useState('');
  const [productWeight, setProductWeight] = useState('');
  const [productNotes, setProductNotes] = useState('');
  
  // Sale Receipt State
  const [saleCustomer, setSaleCustomer] = useState('');
  const [saleProduct, setSaleProduct] = useState('');
  const [saleWeight, setSaleWeight] = useState('');
  const [saleRate, setSaleRate] = useState('');
  const [salePaymentMethod, setSalePaymentMethod] = useState('gold');

  // Queries
  const { data: sales = [], isLoading: salesLoading } = useQuery({
    queryKey: ['sales'],
    queryFn: fetchSales
  });
  
  const { data: products = [], isLoading: productsLoading } = useQuery({
    queryKey: ['finishedProducts'],
    queryFn: fetchFinishedProducts
  });
  
  const { data: materials = [], isLoading: materialsLoading } = useQuery({
    queryKey: ['rawMaterials'],
    queryFn: fetchRawMaterials
  });
  
  const { data: staff = [], isLoading: staffLoading } = useQuery({
    queryKey: ['staff'],
    queryFn: fetchStaff
  });

  // Filter records based on search term
  const filteredSales = sales.filter((sale: any) => 
    sale.customer.toLowerCase().includes(searchTerm.toLowerCase()) || 
    sale.product_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Handle Raw Materials Receipt Generation
  const generateRawMaterialsReceiptHandler = () => {
    if (!selectedStaff || !selectedMaterial || !materialQuantity) {
      toast.error('Please fill all required fields');
      return;
    }
    
    const staffObj = staff.find((s: any) => s.id.toString() === selectedStaff);
    const materialObj = materials.find((m: any) => m.id.toString() === selectedMaterial);
    
    if (!staffObj || !materialObj) {
      toast.error('Selected staff or material not found');
      return;
    }
    
    const receiptData = {
      staff: staffObj.name,
      material: materialObj.name,
      quantity: parseFloat(materialQuantity),
      unit: materialObj.unit,
      date: new Date().toISOString().split('T')[0],
      notes: materialNotes
    };
    
    const receiptContent = generateRawMaterialsReceipt(receiptData);
    
    printReceipt('raw-materials', receiptData)
      .then(success => {
        if (success) {
          toast.success('Receipt has been sent to printer');
        } else {
          toast.error('Failed to print receipt');
        }
      });
  };

  // Handle Finished Product Receipt Generation
  const generateFinishedProductReceiptHandler = () => {
    if (!productStaff || !selectedProduct || !productMaterial || !productWeight) {
      toast.error('Please fill all required fields');
      return;
    }
    
    const staffObj = staff.find((s: any) => s.id.toString() === productStaff);
    const productObj = products.find((p: any) => p.id.toString() === selectedProduct);
    const materialObj = materials.find((m: any) => m.id.toString() === productMaterial);
    
    if (!staffObj || !productObj || !materialObj) {
      toast.error('Selected staff, product, or material not found');
      return;
    }
    
    const receiptData = {
      staff: staffObj.name,
      product: productObj.name,
      material: materialObj.name,
      weight: parseFloat(productWeight),
      unit: productObj.unit,
      date: new Date().toISOString().split('T')[0],
      notes: productNotes
    };
    
    const receiptContent = generateFinishedProductReceipt(receiptData);
    
    printReceipt('finished-product', receiptData)
      .then(success => {
        if (success) {
          toast.success('Receipt has been sent to printer');
        } else {
          toast.error('Failed to print receipt');
        }
      });
  };

  // Handle Sales Receipt Generation
  const generateSaleReceiptHandler = () => {
    if (!saleCustomer || !saleProduct || !saleWeight || !saleRate) {
      toast.error('Please fill all required fields');
      return;
    }
    
    const productObj = products.find((p: any) => p.id.toString() === saleProduct);
    
    if (!productObj) {
      toast.error('Selected product not found');
      return;
    }
    
    const total = parseFloat(saleWeight) * parseFloat(saleRate);
    
    const receiptData = {
      customer: saleCustomer,
      product: productObj.name,
      weight: parseFloat(saleWeight),
      unit: productObj.unit,
      rate: parseFloat(saleRate),
      total: total,
      date: new Date().toISOString().split('T')[0],
      paymentMethod: salePaymentMethod
    };
    
    const receiptContent = generateSalesReceipt(receiptData);
    
    printReceipt('sale', receiptData)
      .then(success => {
        if (success) {
          toast.success('Receipt has been sent to printer');
        } else {
          toast.error('Failed to print receipt');
        }
      });
  };

  // Generate Receipt for Existing Sale
  const generateExistingSaleReceipt = (sale: any) => {
    const receiptData = {
      customer: sale.customer,
      product: sale.product_name,
      weight: sale.weight,
      unit: 'g', // Default unit
      rate: sale.amount / sale.weight,
      total: sale.amount,
      date: sale.date,
      paymentMethod: sale.payment_method || 'gold'
    };
    
    const receiptContent = generateSalesReceipt(receiptData);
    
    printReceipt('sale', receiptData)
      .then(success => {
        if (success) {
          toast.success('Receipt has been sent to printer');
        } else {
          toast.error('Failed to print receipt');
        }
      });
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Receipts</h1>
          <p className="text-muted-foreground">Generate and print receipts for various operations.</p>
        </div>
        
        <Tabs defaultValue="generate" className="w-full">
          <TabsList>
            <TabsTrigger value="generate">Generate Receipt</TabsTrigger>
            <TabsTrigger value="history">Receipt History</TabsTrigger>
          </TabsList>
          
          <TabsContent value="generate" className="space-y-4 pt-4">
            <div className="flex items-center gap-4">
              <Label>Receipt Type</Label>
              <Select value={receiptType} onValueChange={setReceiptType}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Select receipt type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="raw-materials">Raw Materials Issue</SelectItem>
                  <SelectItem value="finished-product">Finished Product</SelectItem>
                  <SelectItem value="sale">Sales Receipt</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <Card>
              <CardHeader>
                <CardTitle>
                  {receiptType === 'raw-materials' 
                    ? 'Raw Materials Issue Receipt' 
                    : receiptType === 'finished-product'
                    ? 'Finished Product Receipt'
                    : 'Sales Receipt'
                  }
                </CardTitle>
              </CardHeader>
              <CardContent>
                {receiptType === 'raw-materials' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="staff">Staff</Label>
                        <Select value={selectedStaff} onValueChange={setSelectedStaff}>
                          <SelectTrigger id="staff">
                            <SelectValue placeholder="Select staff" />
                          </SelectTrigger>
                          <SelectContent>
                            {staffLoading ? (
                              <SelectItem value="loading">Loading...</SelectItem>
                            ) : (
                              staff.map((s: any) => (
                                <SelectItem key={s.id} value={s.id.toString()}>
                                  {s.name}
                                </SelectItem>
                              ))
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="material">Material</Label>
                        <Select value={selectedMaterial} onValueChange={setSelectedMaterial}>
                          <SelectTrigger id="material">
                            <SelectValue placeholder="Select material" />
                          </SelectTrigger>
                          <SelectContent>
                            {materialsLoading ? (
                              <SelectItem value="loading">Loading...</SelectItem>
                            ) : (
                              materials.map((m: any) => (
                                <SelectItem key={m.id} value={m.id.toString()}>
                                  {m.name} ({m.purity || 'N/A'})
                                </SelectItem>
                              ))
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="quantity">Quantity</Label>
                        <Input 
                          id="quantity" 
                          type="number" 
                          value={materialQuantity}
                          onChange={(e) => setMaterialQuantity(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="unit">Unit</Label>
                        <Input 
                          id="unit" 
                          value={selectedMaterial && materials.find((m: any) => m.id.toString() === selectedMaterial)?.unit || ''}
                          readOnly
                          className="bg-gray-50"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="notes">Notes</Label>
                      <Input 
                        id="notes" 
                        value={materialNotes}
                        onChange={(e) => setMaterialNotes(e.target.value)}
                        placeholder="Any additional notes" 
                      />
                    </div>
                    <div className="flex justify-end">
                      <Button 
                        className="gap-2"
                        onClick={generateRawMaterialsReceiptHandler}
                      >
                        <Printer className="h-4 w-4" /> 
                        Generate Receipt
                      </Button>
                    </div>
                  </div>
                )}
                
                {receiptType === 'finished-product' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="product-staff">Staff</Label>
                        <Select value={productStaff} onValueChange={setProductStaff}>
                          <SelectTrigger id="product-staff">
                            <SelectValue placeholder="Select staff" />
                          </SelectTrigger>
                          <SelectContent>
                            {staffLoading ? (
                              <SelectItem value="loading">Loading...</SelectItem>
                            ) : (
                              staff.map((s: any) => (
                                <SelectItem key={s.id} value={s.id.toString()}>
                                  {s.name}
                                </SelectItem>
                              ))
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="product">Product</Label>
                        <Select value={selectedProduct} onValueChange={setSelectedProduct}>
                          <SelectTrigger id="product">
                            <SelectValue placeholder="Select product" />
                          </SelectTrigger>
                          <SelectContent>
                            {productsLoading ? (
                              <SelectItem value="loading">Loading...</SelectItem>
                            ) : (
                              products.map((p: any) => (
                                <SelectItem key={p.id} value={p.id.toString()}>
                                  {p.name}
                                </SelectItem>
                              ))
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="material-used">Material Used</Label>
                        <Select value={productMaterial} onValueChange={setProductMaterial}>
                          <SelectTrigger id="material-used">
                            <SelectValue placeholder="Select material" />
                          </SelectTrigger>
                          <SelectContent>
                            {materialsLoading ? (
                              <SelectItem value="loading">Loading...</SelectItem>
                            ) : (
                              materials.map((m: any) => (
                                <SelectItem key={m.id} value={m.id.toString()}>
                                  {m.name} ({m.purity || 'N/A'})
                                </SelectItem>
                              ))
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="product-weight">Weight</Label>
                        <Input 
                          id="product-weight" 
                          type="number" 
                          value={productWeight}
                          onChange={(e) => setProductWeight(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="product-notes">Quality Notes</Label>
                      <Input 
                        id="product-notes" 
                        value={productNotes}
                        onChange={(e) => setProductNotes(e.target.value)}
                        placeholder="Any quality notes" 
                      />
                    </div>
                    <div className="flex justify-end">
                      <Button 
                        className="gap-2"
                        onClick={generateFinishedProductReceiptHandler}
                      >
                        <Printer className="h-4 w-4" /> 
                        Generate Receipt
                      </Button>
                    </div>
                  </div>
                )}
                
                {receiptType === 'sale' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="customer">Customer Name</Label>
                        <Input 
                          id="customer" 
                          value={saleCustomer}
                          onChange={(e) => setSaleCustomer(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="sale-product">Product</Label>
                        <Select value={saleProduct} onValueChange={setSaleProduct}>
                          <SelectTrigger id="sale-product">
                            <SelectValue placeholder="Select product" />
                          </SelectTrigger>
                          <SelectContent>
                            {productsLoading ? (
                              <SelectItem value="loading">Loading...</SelectItem>
                            ) : (
                              products.map((p: any) => (
                                <SelectItem key={p.id} value={p.id.toString()}>
                                  {p.name} ({p.weight}{p.unit})
                                </SelectItem>
                              ))
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="weight">Weight</Label>
                        <Input 
                          id="weight" 
                          type="number" 
                          value={saleWeight}
                          onChange={(e) => setSaleWeight(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="rate">Gold Rate (per g)</Label>
                        <Input 
                          id="rate" 
                          type="number" 
                          value={saleRate}
                          onChange={(e) => setSaleRate(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="total">Total Gold Due (g)</Label>
                        <Input 
                          id="total" 
                          value={saleWeight && saleRate ? (parseFloat(saleWeight) * parseFloat(saleRate)).toFixed(2) : ''}
                          readOnly
                          className="bg-gray-50"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="payment-method">Payment Method</Label>
                        <Select value={salePaymentMethod} onValueChange={setSalePaymentMethod}>
                          <SelectTrigger id="payment-method">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="gold">Gold</SelectItem>
                            <SelectItem value="cash">Cash</SelectItem>
                            <SelectItem value="upi">UPI</SelectItem>
                            <SelectItem value="card">Credit/Debit Card</SelectItem>
                            <SelectItem value="bank">Bank Transfer</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <Button 
                        className="gap-2"
                        onClick={generateSaleReceiptHandler}
                      >
                        <Printer className="h-4 w-4" /> 
                        Generate Receipt
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="history" className="pt-4">
            <div className="flex items-center space-x-2 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search receipts by customer or product..."
                  className="pl-8"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="date-filter" className="whitespace-nowrap">Date Range:</Label>
                <Select defaultValue="all">
                  <SelectTrigger id="date-filter" className="w-[180px]">
                    <SelectValue placeholder="Select date range" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Time</SelectItem>
                    <SelectItem value="today">Today</SelectItem>
                    <SelectItem value="week">This Week</SelectItem>
                    <SelectItem value="month">This Month</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <Card>
              <CardHeader>
                <CardTitle>Receipt History</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <table className="min-w-full divide-y divide-border">
                    <thead>
                      <tr className="bg-muted/50">
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Date</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Customer</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Product</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Amount</th>
                        <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border bg-background">
                      {salesLoading ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-3 text-center text-sm">Loading sales data...</td>
                        </tr>
                      ) : filteredSales.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-3 text-center text-sm">No records found.</td>
                        </tr>
                      ) : (
                        filteredSales.map((sale: any) => (
                          <tr key={sale.id}>
                            <td className="px-4 py-3 text-sm">
                              <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-muted-foreground" />
                                {new Date(sale.date).toLocaleDateString()}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-sm">{sale.customer}</td>
                            <td className="px-4 py-3 text-sm">{sale.product_name}</td>
                            <td className="px-4 py-3 text-sm">
                              {sale.payment_method === 'gold' 
                                ? `${sale.amount.toFixed(2)}g Gold`
                                : `₹${sale.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
                              }
                            </td>
                            <td className="px-4 py-3 text-right">
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-8 gap-1"
                                onClick={() => generateExistingSaleReceipt(sale)}
                              >
                                <Printer className="h-4 w-4" />
                                Print
                              </Button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default Receipts;

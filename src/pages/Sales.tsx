
import React, { useState, useEffect } from 'react';
import { MainLayout } from '@/components/Layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { generateSalesReceipt2, printReceipt } from '@/utils/printUtils';

interface Product {
  id: string;
  name: string;
  weight: number;
  unit: string;
}

const SalePage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [customer, setCustomer] = useState<string>('');
  const [selectedProduct, setSelectedProduct] = useState<string>('');
  const [weight, setWeight] = useState<number>(0);
  const [unit, setUnit] = useState<string>('g');
  const [rate, setRate] = useState<number>(0);
  const [total, setTotal] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<string>('gold_995');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [date, setDate] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  const { toast } = useToast();

  // Calculate total whenever weight or rate changes
  useEffect(() => {
    const calculatedTotal = weight * rate;
    setTotal(calculatedTotal);
  }, [weight, rate]);

  // Set today's date as default when component mounts
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    setDate(today);
  }, []);

  // Fetch products when component mounts
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch('http://localhost:5000/api/finished-products');
        if (!response.ok) {
          throw new Error('Failed to fetch products');
        }
        const data = await response.json();
        setProducts(data);
      } catch (error) {
        console.error('Error fetching products:', error);
        toast({
          title: "Error",
          description: "Failed to load products. Server might be offline.",
          variant: "destructive"
        });
      }
    };

    fetchProducts();
  }, [toast]);

  const handleWeightChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Parse the string value to a number before setting it
    const value = parseFloat(e.target.value);
    setWeight(isNaN(value) ? 0 : value);
  };

  const handleRateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Parse the string value to a number before setting it
    const value = parseFloat(e.target.value);
    setRate(isNaN(value) ? 0 : value);
  };

  const handleSale = async () => {
    if (!customer || !selectedProduct || !weight || !rate || !total) {
      toast({
        title: "Missing information",
        description: "Please fill all required fields before processing the sale.",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);

    try {
      // Get product details
      const product = products.find(p => p.id === selectedProduct);
      if (!product) {
        throw new Error('Selected product not found');
      }

      const saleData = {
        customer,
        productId: parseInt(selectedProduct),
        weight,
        unit,
        amount: total, // This is the calculated total gold to receive
        paymentMethod,
        date,
        notes
      };

      // Submit sale to API
      const response = await fetch('http://localhost:5000/api/sales', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(saleData),
      });

      if (!response.ok) {
        throw new Error('Failed to process sale');
      }

      // Print receipt
      await printReceipt('sale', generateSalesReceipt2({
        customer,
        product: product.name,
        weight,
        unit,
        rate,
        total,
        paymentMethod: paymentMethod === 'gold_995' ? 'Gold 995' : 'Gold 999',
        date,
        notes
      }));

      toast({
        title: "Success",
        description: "Sale processed successfully and receipt printed.",
      });

      // Reset form
      setCustomer('');
      setSelectedProduct('');
      setWeight(0);
      setRate(0);
      setTotal(0);
      setNotes('');
      
      // Reset date to today
      const today = new Date().toISOString().split('T')[0];
      setDate(today);

    } catch (error) {
      console.error('Error processing sale:', error);
      toast({
        title: "Error",
        description: "Failed to process sale. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Sales</h1>
          <p className="text-muted-foreground">Process a new sale and generate receipt</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>New Sale</CardTitle>
            <CardDescription>Enter the sale information</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="customer">Customer Name</Label>
                  <Input 
                    id="customer" 
                    value={customer} 
                    onChange={(e) => setCustomer(e.target.value)} 
                    placeholder="Enter customer name"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="product">Product</Label>
                  <Select value={selectedProduct} onValueChange={setSelectedProduct}>
                    <SelectTrigger id="product">
                      <SelectValue placeholder="Select product" />
                    </SelectTrigger>
                    <SelectContent>
                      {products.length === 0 ? (
                        <SelectItem value="none" disabled>No products available</SelectItem>
                      ) : (
                        products.map((product) => (
                          <SelectItem key={product.id} value={product.id}>
                            {product.name} ({product.weight}{product.unit})
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="weight">Weight</Label>
                  <div className="flex space-x-2">
                    <Input 
                      id="weight" 
                      type="number" 
                      value={weight || ''} 
                      onChange={handleWeightChange}
                      placeholder="0.0"
                    />
                    <Select value={unit} onValueChange={setUnit}>
                      <SelectTrigger className="w-20">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="g">g</SelectItem>
                        <SelectItem value="kg">kg</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="rate">Rate</Label>
                  <Input 
                    id="rate" 
                    type="number" 
                    value={rate || ''} 
                    onChange={handleRateChange}
                    placeholder="0.0"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="total">Total Gold to Receive</Label>
                  <Input 
                    id="total" 
                    type="number" 
                    value={total || ''} 
                    readOnly 
                    className="bg-muted"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="paymentMethod">Payment Method</Label>
                  <RadioGroup 
                    id="paymentMethod" 
                    value={paymentMethod} 
                    onValueChange={setPaymentMethod} 
                    className="flex space-x-4"
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="gold_995" id="gold_995" />
                      <Label htmlFor="gold_995">Gold 995</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="gold_999" id="gold_999" />
                      <Label htmlFor="gold_999">Gold 999</Label>
                    </div>
                  </RadioGroup>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="date">Date</Label>
                  <Input 
                    id="date" 
                    type="date" 
                    value={date} 
                    onChange={(e) => setDate(e.target.value)} 
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Input 
                  id="notes" 
                  value={notes} 
                  onChange={(e) => setNotes(e.target.value)} 
                  placeholder="Optional notes about this sale"
                />
              </div>
            </div>
          </CardContent>
          <CardFooter className="justify-end">
            <Button onClick={handleSale} disabled={isLoading}>
              {isLoading ? "Processing..." : "Process Sale"}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </MainLayout>
  );
};

export default SalePage;

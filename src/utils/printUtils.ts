
/**
 * Utility for handling receipt printing functionality
 * Compatible with printers connected via RS-232
 */

// Function to format the current date and time for receipts
export const formatDateTime = (): string => {
  const now = new Date();
  return now.toLocaleString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
};

// Function to generate a unique receipt number
export const generateReceiptNumber = (): string => {
  const now = new Date();
  const timestamp = now.getTime().toString().slice(-6);
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `RCN-${timestamp}-${random}`;
};

// Class to handle printer communication
class ReceiptPrinter {
  // This would contain the actual RS-232 communication logic
  // For now, we'll simulate the printing process
  
  static async printReceipt(receiptContent: string): Promise<boolean> {
    // In a real implementation, this would use a library to communicate
    // with the printer via RS-232 port
    
    console.log('Printing receipt via RS-232...');
    console.log('Receipt content:', receiptContent);
    
    // Simulate printer communication delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return true; // Return success
  }

  static async printMultipleCopies(receiptContent: string, copies: number = 2): Promise<boolean> {
    console.log(`Printing ${copies} copies of receipt via RS-232...`);
    
    try {
      for (let i = 1; i <= copies; i++) {
        console.log(`Printing copy #${i}...`);
        await ReceiptPrinter.printReceipt(receiptContent);
      }
      return true;
    } catch (error) {
      console.error('Error printing multiple copies:', error);
      return false;
    }
  }
}

// Function to generate raw materials issue receipt with copy designation
export const generateRawMaterialsReceipt = (data: {
  staff: string;
  material: string;
  quantity: number;
  unit: string;
  date: string;
  notes?: string;
}, isCopy: boolean = false): string => {
  const receiptNumber = generateReceiptNumber();
  const dateTime = formatDateTime();
  
  return `
===========================================
            RATNARAJ CNC
===========================================
RAW MATERIALS ISSUE RECEIPT ${isCopy ? '(COPY)' : '(ORIGINAL)'}
===========================================
Receipt No: ${receiptNumber}
Date & Time: ${dateTime}
-------------------------------------------
Staff: ${data.staff}
Material: ${data.material}
Quantity: ${data.quantity} ${data.unit}
Issue Date: ${data.date}
${data.notes ? `Notes: ${data.notes}` : ''}
-------------------------------------------
${isCopy ? 'Staff Copy' : 'Office Copy'}

Received By: ________________________

Authorized Signature: _______________
===========================================
  `;
};

// Function to generate gold balls receipt with copy designation
export const generateGoldBallsReceipt = (data: {
  staff: string;
  rawMaterial: string;
  quantity: number;
  weight: number;
  unit: string;
  date: string;
  notes?: string;
}, isCopy: boolean = false): string => {
  const receiptNumber = generateReceiptNumber();
  const dateTime = formatDateTime();
  
  return `
===========================================
            RATNARAJ CNC
===========================================
GOLD BALLS RECEIPT ${isCopy ? '(COPY)' : '(ORIGINAL)'}
===========================================
Receipt No: ${receiptNumber}
Date & Time: ${dateTime}
-------------------------------------------
Staff: ${data.staff}
From Material: ${data.rawMaterial}
Quantity: ${data.quantity} balls
Weight: ${data.weight} ${data.unit}
Production Date: ${data.date}
${data.notes ? `Notes: ${data.notes}` : ''}
-------------------------------------------
${isCopy ? 'Staff Copy' : 'Office Copy'}

Received By: ________________________

Authorized Signature: _______________
===========================================
  `;
};

// Function to generate designed balls receipt with copy designation
export const generateDesignedBallsReceipt = (data: {
  staff: string;
  goldBalls: string;
  designType: string;
  quantity: number;
  weight: number;
  unit: string;
  date: string;
  notes?: string;
}, isCopy: boolean = false): string => {
  const receiptNumber = generateReceiptNumber();
  const dateTime = formatDateTime();
  
  return `
===========================================
            RATNARAJ CNC
===========================================
DESIGNED BALLS RECEIPT ${isCopy ? '(COPY)' : '(ORIGINAL)'}
===========================================
Receipt No: ${receiptNumber}
Date & Time: ${dateTime}
-------------------------------------------
Staff: ${data.staff}
Gold Balls: ${data.goldBalls}
Design Type: ${data.designType}
Quantity: ${data.quantity} balls
Weight: ${data.weight} ${data.unit}
Production Date: ${data.date}
${data.notes ? `Notes: ${data.notes}` : ''}
-------------------------------------------
${isCopy ? 'Staff Copy' : 'Office Copy'}

Received By: ________________________

Authorized Signature: _______________
===========================================
  `;
};

// Function to generate finished product receipt with copy designation
export const generateFinishedProductReceipt = (data: {
  staff: string;
  product: string;
  material?: string;
  weight: number;
  unit: string;
  date: string;
  notes?: string;
}, isCopy: boolean = false): string => {
  const receiptNumber = generateReceiptNumber();
  const dateTime = formatDateTime();
  
  return `
===========================================
            RATNARAJ CNC
===========================================
FINISHED PRODUCT RECEIPT ${isCopy ? '(COPY)' : '(ORIGINAL)'}
===========================================
Receipt No: ${receiptNumber}
Date & Time: ${dateTime}
-------------------------------------------
Staff: ${data.staff}
Product: ${data.product}
${data.material ? `Material: ${data.material}` : ''}
Weight: ${data.weight} ${data.unit}
Received Date: ${data.date}
${data.notes ? `Quality Notes: ${data.notes}` : ''}
-------------------------------------------
${isCopy ? 'Staff Copy' : 'Office Copy'}

Received By: ________________________

Authorized Signature: _______________
===========================================
  `;
};

// Function to generate mala (gold chain) receipt with copy designation
export const generateMalaReceipt = (data: {
  staff: string;
  designedBalls: string;
  quantity: number;
  weight: number;
  unit: string;
  date: string;
  notes?: string;
}, isCopy: boolean = false): string => {
  const receiptNumber = generateReceiptNumber();
  const dateTime = formatDateTime();
  
  return `
===========================================
            RATNARAJ CNC
===========================================
MALA (GOLD CHAIN) RECEIPT ${isCopy ? '(COPY)' : '(ORIGINAL)'}
===========================================
Receipt No: ${receiptNumber}
Date & Time: ${dateTime}
-------------------------------------------
Staff: ${data.staff}
From Designed Balls: ${data.designedBalls}
Quantity: ${data.quantity} chains
Weight: ${data.weight} ${data.unit}
Production Date: ${data.date}
${data.notes ? `Notes: ${data.notes}` : ''}
-------------------------------------------
${isCopy ? 'Staff Copy' : 'Office Copy'}

Received By: ________________________

Authorized Signature: _______________
===========================================
  `;
};

// Function to generate sales receipt with copy designation
export const generateSalesReceipt = (data: {
  customer: string;
  product: string;
  weight: number;
  unit: string;
  rate: number;
  total: number;
  date: string;
  paymentMethod?: string;
}, isCopy: boolean = false): string => {
  const receiptNumber = generateReceiptNumber();
  const dateTime = formatDateTime();
  
  return `
===========================================
            RATNARAJ CNC
===========================================
SALES RECEIPT ${isCopy ? '(COPY)' : '(ORIGINAL)'}
===========================================
Receipt No: ${receiptNumber}
Date & Time: ${dateTime}
-------------------------------------------
Customer: ${data.customer}
Product: ${data.product}
Weight: ${data.weight} ${data.unit}
Rate: ${data.rate.toFixed(2)}/${data.unit}
-------------------------------------------
Total Gold Due: ${data.total.toFixed(2)} ${data.unit}
Payment Method: ${data.paymentMethod || 'Gold'}
-------------------------------------------
${isCopy ? 'Customer Copy' : 'Office Copy'}

Thank you for your business!

Authorized Signature: _______________
===========================================
  `;
};

// Main function to print a receipt with multiple copies
export const printReceipt = async (
  type: 'raw-materials' | 'finished-product' | 'sale' | 'gold-balls' | 'designed-balls' | 'mala',
  data: any
): Promise<boolean> => {
  try {
    // Generate both original and copy receipts
    let originalReceipt = '';
    let copyReceipt = '';
    
    if (type === 'raw-materials') {
      originalReceipt = generateRawMaterialsReceipt(data, false);
      copyReceipt = generateRawMaterialsReceipt(data, true);
    } else if (type === 'finished-product') {
      originalReceipt = generateFinishedProductReceipt(data, false);
      copyReceipt = generateFinishedProductReceipt(data, true);
    } else if (type === 'sale') {
      originalReceipt = generateSalesReceipt(data, false);
      copyReceipt = generateSalesReceipt(data, true);
    } else if (type === 'gold-balls') {
      originalReceipt = generateGoldBallsReceipt(data, false);
      copyReceipt = generateGoldBallsReceipt(data, true);
    } else if (type === 'designed-balls') {
      originalReceipt = generateDesignedBallsReceipt(data, false);
      copyReceipt = generateDesignedBallsReceipt(data, true);
    } else if (type === 'mala') {
      originalReceipt = generateMalaReceipt(data, false);
      copyReceipt = generateMalaReceipt(data, true);
    }
    
    if (!originalReceipt || !copyReceipt) {
      throw new Error('Failed to generate receipt content');
    }
    
    // Print the receipts
    console.log('Printing original receipt (Office Copy)...');
    await ReceiptPrinter.printReceipt(originalReceipt);
    
    console.log('Printing copy receipt (Customer/Staff Copy)...');
    await ReceiptPrinter.printReceipt(copyReceipt);
    
    return true;
  } catch (error) {
    console.error('Error printing receipts:', error);
    return false;
  }
}

// Function to show a print preview for both copies
export const showReceiptPreview = (receiptContent: string): void => {
  // Create a new window with receipt content
  const printWindow = window.open('', '_blank', 'width=400,height=600');
  
  if (printWindow) {
    printWindow.document.write(`
      <html>
        <head>
          <title>Receipt Preview</title>
          <style>
            body {
              font-family: monospace;
              padding: 20px;
              white-space: pre;
              line-height: 1.2;
            }
            .receipt {
              border: 1px solid #ccc;
              padding: 10px;
              margin-bottom: 20px;
            }
            @media print {
              .print-buttons {
                display: none;
              }
            }
          </style>
        </head>
        <body>
          <div class="print-buttons">
            <button onclick="window.print()">Print Receipt</button>
            <button onclick="window.close()">Close</button>
          </div>
          <div class="receipt">
            ${receiptContent}
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  }
};

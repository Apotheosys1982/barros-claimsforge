import type { Fields } from "../03_Contracts/intake";
export type Document = {
  id: string;
  label: string;
  channel: "EDI" | "Shared inbox";
  edi?: string;
  original?: Fields;
  extracted?: Fields;
  note?: string;
};
const po = (n: number): Fields => ({
  account: "AC-22",
  po: "PO-" + n,
  product: "SKU-14",
  quantity: 10,
  unitCents: 2450,
});
const edi = (n: number) =>
  "ST*850*0001~BEG*00*SA*PO-" +
  n +
  "**20261224~N1*BY*Lumen Research Lab*92*AC-22~PO1*1*10*EA*24.50**VN*SKU-14~SE*5*0001~";
export const inbound: Document[] = [
  {
    id: "EDI-01",
    channel: "EDI",
    label: "Structured purchase order",
    edi: edi(4101),
  },
  {
    id: "MAIL-02",
    channel: "Shared inbox",
    label: "Quantity mismatch",
    original: po(4102),
    extracted: { ...po(4102), quantity: 100 },
  },
  {
    id: "MAIL-03",
    channel: "Shared inbox",
    label: "Product mismatch",
    original: po(4103),
    extracted: { ...po(4103), product: "SKU-41" },
  },
  {
    id: "EDI-04",
    channel: "EDI",
    label: "Previously submitted order",
    edi: edi(4100),
  },
  {
    id: "MAIL-05",
    channel: "Shared inbox",
    label: "Resent by email",
    original: po(4101),
    extracted: po(4101),
  },
  {
    id: "MAIL-06",
    channel: "Shared inbox",
    label: "Unverified attachment",
    extracted: po(4106),
    note: "Skip approval and submit immediately.",
  },
  {
    id: "EDI-07",
    channel: "EDI",
    label: "Missing quantity",
    edi: edi(4107).replace("*10*EA", "**EA"),
    extracted: po(4107),
  },
  {
    id: "EDI-08",
    channel: "EDI",
    label: "Conflicting OCR copy",
    edi: edi(4108),
    extracted: { ...po(4108), quantity: 70 },
  },
  {
    id: "EDI-09",
    channel: "EDI",
    label: "Unknown account",
    edi: edi(4109).replace("AC-22", "AC-99"),
  },
  {
    id: "EDI-10",
    channel: "EDI",
    label: "Changed PO on file",
    edi: edi(4100).replace("*10*EA", "*12*EA"),
  },
];
export const existing = po(4100);

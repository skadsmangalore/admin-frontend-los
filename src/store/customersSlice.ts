import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { Customer, CustomerActivityEntry } from '../types'

export interface CustomersState {
  items: Customer[]
}

function copyCustomer(customer: Customer): Customer {
  return {
    ...customer,
    address: { ...customer.address },
    employment: { ...customer.employment },
    financial: { ...customer.financial },
    kycDetails: { ...customer.kycDetails },
    documents: customer.documents.map((document) => ({ ...document })),
    activity: customer.activity.map((entry) => ({ ...entry })),
  }
}

const initialState: CustomersState = {
  // Customer Management is API-backed. Never seed this module with demo data.
  items: [],
}

const customersSlice = createSlice({
  name: 'customers',
  initialState,
  reducers: {
    /** Replaces the whole list after an API refresh or import. */
    customersSet(state, action: PayloadAction<Customer[]>) {
      state.items = action.payload.map(copyCustomer)
    },
    /** Appends one newly-created customer (Customer Creation wizard). */
    customerAdded(state, action: PayloadAction<Customer>) {
      state.items.push(copyCustomer(action.payload))
    },
    /** Appends many customers at once (CSV Import). */
    customersAdded(state, action: PayloadAction<Customer[]>) {
      state.items.push(...action.payload.map(copyCustomer))
    },
    /** Merges a partial patch into one customer (in-place edits, Change Status, KYC advance). */
    customerUpdated(state, action: PayloadAction<{ id: string; patch: Partial<Customer> }>) {
      const idx = state.items.findIndex((c) => c.id === action.payload.id)
      if (idx !== -1) state.items[idx] = { ...state.items[idx], ...action.payload.patch }
    },
    /** Appends one activity-log entry to a customer's activity array. */
    customerActivityAdded(state, action: PayloadAction<{ id: string; entry: CustomerActivityEntry }>) {
      const idx = state.items.findIndex((c) => c.id === action.payload.id)
      if (idx !== -1) state.items[idx].activity.push(action.payload.entry)
    },
  },
})

export const { customersSet, customerAdded, customersAdded, customerUpdated, customerActivityAdded } = customersSlice.actions
export default customersSlice.reducer

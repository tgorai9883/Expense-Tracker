from typing import Optional
from langchain_core.pydantic_v1 import BaseModel, Field

class Expense(BaseModel):
        amount: Optional[float] = Field(title="expense", description="Expense made on the transaction")
        merchant: Optional[str]  = Field(title="merchant", description="Merchant name for the transaction")
        currency: Optional[str]  = Field(title="currency", description="3-letter currency code (e.g., INR, USD)")
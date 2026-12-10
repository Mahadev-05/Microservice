
from pydantic import BaseModel
from uuid import UUID


class ProductCreate(BaseModel):
    name: str
    description: str
    price: float
    category_id: int
    stock_quantity:int
    image_url:str


class ProductResponse(BaseModel):
    id: UUID
    name: str
    price: float
    description: str | None = None
    category_id: int | None = None
    stock_quantity: int | None = None
    image_url: str | None = None
    is_active: bool | None = None
    
    class Config:
        from_attributes = True

class ProductUpdate(BaseModel):
    name:str|None=None
    description:str|None=None
    price:float|None=None
    image_url:str|None=None
    stock_quantity:int|None=None
    category_id:int|None=None
    is_active:bool|None=None
    
    # class Config:
    #     from_attribute = True

class ChangeStockQuantity(BaseModel):
    quantity:int

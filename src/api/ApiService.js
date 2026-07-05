const API_SERVICE = "http://localhost:8080/api/products"

export const GetProducts = async () => {
    const response = await fetch(API_SERVICE);
    const data = await response.json();
    return data;
}

export const CreateProduct = async (productData) => {
    console.log("Data yang akan dikirim:", JSON.stringify(productData, null, 2));
    const response = await fetch(API_SERVICE, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(productData),
    });
    return await response.json();
}

export const UpdateProduct = async (id, productData) => {
    const response = await fetch(`${API_SERVICE}/${id}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(productData),
    });
    return await response.json();
}

export const DeleteProduct = async (id) => {
    const response = await fetch(`${API_SERVICE}/${id}`, {
        method: 'DELETE',
    });
    if (!response.ok) {
        throw new Error("Failed to delete product");
    }
    return true;
}
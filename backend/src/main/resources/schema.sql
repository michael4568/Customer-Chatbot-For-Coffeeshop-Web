CREATE TABLE IF NOT EXISTS products (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    description VARCHAR(1000),
    ingredients VARCHAR(500),
    price DOUBLE NOT NULL,
    rating DOUBLE,
    image_path VARCHAR(255)
);

FROM node:18

WORKDIR /app

COPY package.json tsconfig.json next.config.js ./
COPY app ./app

RUN npm install

EXPOSE 3000
CMD ["npm", "run", "dev"]

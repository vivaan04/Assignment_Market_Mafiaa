FROM node:18

WORKDIR /app

COPY package.json tsconfig.json ./ 
COPY prisma ./prisma
COPY src ./src

RUN npm install
RUN npx prisma generate
RUN npm run build

EXPOSE 3001
CMD ["node", "dist/main.js"]

FROM node:24-alpine
WORKDIR /srv
COPY budget.mjs index.mjs provider.mjs ./
ENV HOST=0.0.0.0 PORT=8080
USER node
EXPOSE 8080
CMD ["node","index.mjs"]

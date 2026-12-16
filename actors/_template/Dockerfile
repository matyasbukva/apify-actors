# Base images: https://docs.apify.com/sdk/js/docs/guides/docker-images
FROM apify/actor-node:24

# Copy only the manifests first so the dependency layer is cached between builds.
COPY --chown=myuser:myuser package*.json ./

RUN npm --quiet set progress=false \
    && if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi \
    && echo "Node.js version:" \
    && node --version \
    && rm -r ~/.npm

# Copy the source. Tests, fixtures and local storage are excluded by .dockerignore.
COPY --chown=myuser:myuser . ./

CMD ["node", "src/main.js"]

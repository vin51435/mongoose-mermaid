# 🧩 mongoose-mermaid

> Generate beautiful **ER diagrams** from your **Mongoose schemas** — powered by [Mermaid.js](https://mermaid.js.org/).

[![npm version](https://img.shields.io/npm/v/mongoose-mermaid.svg)](https://www.npmjs.com/package/mongoose-mermaid)
[![license](https://img.shields.io/github/license/vinaypoojary/mongoose-mermaid.svg)](LICENSE)
[![Build Status](https://img.shields.io/github/actions/workflow/status/vinaypoojary/mongoose-mermaid/ci.yml?branch=main)](https://github.com/vinaypoojary/mongoose-mermaid/actions)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/vinaypoojary/mongoose-mermaid/issues)

---

## 🚀 Overview

`mongoose-mermaid` is a developer tool that **converts your Mongoose models into Mermaid ER diagrams**, helping you visualize your MongoDB data structure instantly.

### ✨ Features

- 🔍 Parse existing **Mongoose schemas**
- 🧠 Detect **relationships** (references between models)
- 🖼️ Generate **Mermaid ER diagram** syntax
- 🧩 Works via **CLI or programmatically**
- ⚙️ Built with **TypeScript**

---

## 📦 Installation

```bash
npm install mongoose-mermaid --save-dev
# or
yarn add mongoose-mermaid --dev
```

---

## 🧰 Usage

### 1️⃣ CLI

```bash
npx mongoose-mermaid ./models --out diagram.mmd
```

This will:

- Parse all Mongoose models in `./models/`
- Generate a file `diagram.mmd` with Mermaid ER diagram syntax

You can then render it in:

- VS Code Markdown preview
- GitHub Markdown (Mermaid supported)
- [Mermaid Live Editor](https://mermaid.live)

### 2️⃣ Programmatic API

```ts
import { generateMermaidERD } from "mongoose-mermaid";

await generateMermaidERD({
  input: "./models",
  output: "./diagram.mmd",
});
```

---

## 🧪 Example Output

For example, given this schema:

```js
const UserSchema = new mongoose.Schema({
  name: String,
  posts: [{ type: mongoose.Schema.Types.ObjectId, ref: "Post" }],
});
```

You get this Mermaid output:

```mermaid
erDiagram
  USER {
    string name
  }
  POST {
    string title
  }
  USER ||--o{ POST : "posts"
```

---

## ⚙️ Configuration (optional)

You can customize:

- Output file path
- Model include/exclude patterns
- Relationship detection logic

```bash
npx mongoose-mermaid --input src/models --out docs/schema.mmd --ignore temp
```

---

## 🤝 Contributing

Pull requests are welcome!
If you’d like to help improve the tool, please:

1. Fork the repo
2. Create a feature branch (`git checkout -b feature/my-feature`)
3. Commit changes (`git commit -m "Add new feature"`)
4. Push and open a PR

---

## 🧾 License

MIT © [Vinay Poojary](https://github.com/vinaypoojary)

---

## ⭐️ Support

If you find this useful:

- Give it a ⭐️ on [GitHub](https://github.com/vinaypoojary/mongoose-mermaid)
- Share feedback and ideas in Issues

---

> _Made with ❤️ and a love for clean diagrams._

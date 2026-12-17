# The six-tap challenge

<p align="center">
  <a href="https://mobylah.com/lights/b33b">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="images/cover-dark.svg">
      <img src="images/cover.svg" width="100%" alt="Mobylah MCP — A phone for your AI agent. Try the six-tap Lights challenge in a guest web phone.">
    </picture>
  </a>
</p>

The cover illustrates a run of the [example client](../examples/lights.mjs). It reads the tiles and calculates a shortest path. Each tap flips the selected tile and its horizontal and vertical neighbors. The client checks the returned board before using the next control ID.

```text
Board   b33b → b31c → b390 → a080 → 2c00 → c800 → 0000
Tap        —     15     13      8      5      2      1
Lights    10      8      7      3      3      3      0
```

The [offline test](../tests/lights.test.mjs) checks all 4,096 reachable boards. Your agent can take a different route to the same result.

[Open B33B](https://mobylah.com/lights/b33b) · [Pair your agent](connect.md) · [Home](../README.md)

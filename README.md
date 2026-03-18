# ioBroker.marstek-local

Local UDP adapter for Marstek battery systems in ioBroker.

## Features

- Local communication via UDP
- Polls battery data directly from the device
- No cloud dependency
- Provides states for:
  - battery power
  - battery current
  - battery voltage
  - charge / discharge values
  - further raw values depending on device response

## Installation

### GitHub installation

In ioBroker Admin:

1. Open the **Adapters** tab
2. Click the **cat icon**
3. Select **Custom**
4. Enter the repository URL:

```text
https://github.com/gintonik1980/ioBroker.marstek-local
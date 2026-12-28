# DropNet tests

These open DropNet in real browser windows, connect them to each other and move real files.
They never use the public room service: everything runs on your own computer.

One-time setup:

    pip install playwright
    playwright install chromium
    cd tests
    npm install peer

Run everything from the `dropnet` folder:

    python tests/run.py

Or one file, for example:

    python tests/test_transfers.py

Each line says PASS or FAIL. Run them before publishing a new version.

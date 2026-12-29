/* =====================================
   ULTRON AI - UTR COIN FUNCTION
===================================== */

const copyButton = document.getElementById(
    "copy-button"
);

const contractElement = document.getElementById(
    "contract-address"
);

const copyMessage = document.getElementById(
    "copy-message"
);

const bscScanLink = document.getElementById(
    "bscscan-link"
);

const contractAddress =
    contractElement.textContent.trim();

/* BscScan Link */

bscScanLink.href =
    "https://bscscan.com/token/" + contractAddress;

/* Copy Contract Address */

let resetTimer;

copyButton.addEventListener("click", async () => {

    clearTimeout(resetTimer);

    try {

        await navigator.clipboard.writeText(
            contractAddress
        );

        copyButton.textContent = "Copied ✓";

        copyMessage.textContent =
            "Contract address copied successfully!";

        copyMessage.style.color = "#00ff9d";

    } catch (error) {

        const range = document.createRange();

        range.selectNodeContents(contractElement);

        const selection = window.getSelection();

        selection.removeAllRanges();

        selection.addRange(range);

        copyButton.textContent = "Copy Address";

        copyMessage.textContent =
            "Address selected. Please copy manually.";

        copyMessage.style.color = "#ffce45";

    }

    resetTimer = setTimeout(() => {

        copyButton.textContent = "Copy Address";

        copyMessage.textContent = "";

    }, 3500);

});
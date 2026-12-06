const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MyToken (Decode Token - DCT)", function () {
  let MyToken;
  let token;
  let owner;
  let addr1;
  let addr2;

  const TOKEN_NAME = "Decode Token";
  const TOKEN_SYMBOL = "DCT";
  const DECIMALS = 18;
  const INITIAL_SUPPLY = ethers.parseUnits("1000000", DECIMALS);

  beforeEach(async function () {
    // Get test accounts provided by the local Hardhat network
    [owner, addr1, addr2] = await ethers.getSigners();

    // Deploy a fresh contract instance before every test case
    MyToken = await ethers.getContractFactory("MyToken");
    token = await MyToken.deploy();
    await token.waitForDeployment();
  });

  it("1. Should deploy the contract with a valid address", async function () {
    const address = await token.getAddress();
    expect(ethers.isAddress(address)).to.equal(true);
    expect(address).to.not.equal(ethers.ZeroAddress);
  });

  it("2. Should have the correct token name (Decode Token)", async function () {
    expect(await token.name()).to.equal(TOKEN_NAME);
  });

  it("3. Should have the correct token symbol (DCT)", async function () {
    expect(await token.symbol()).to.equal(TOKEN_SYMBOL);
  });

  it("4. Should have the correct initial token supply (1,000,000 DCT)", async function () {
    expect(await token.totalSupply()).to.equal(INITIAL_SUPPLY);
    expect(await token.decimals()).to.equal(DECIMALS);
  });

  it("5. Should assign the entire initial supply to the deployer", async function () {
    const ownerBalance = await token.balanceOf(owner.address);
    expect(ownerBalance).to.equal(INITIAL_SUPPLY);
  });

  it("6. balanceOf() should return the correct balance for any account", async function () {
    expect(await token.balanceOf(owner.address)).to.equal(INITIAL_SUPPLY);
    expect(await token.balanceOf(addr1.address)).to.equal(0n);
  });

  it("7. Should execute a successful token transfer", async function () {
    const amount = ethers.parseUnits("250", DECIMALS);
    await expect(token.transfer(addr1.address, amount)).to.not.be.reverted;
    expect(await token.balanceOf(addr1.address)).to.equal(amount);
  });

  it("8. Should decrease sender balance correctly after transfer", async function () {
    const amount = ethers.parseUnits("500", DECIMALS);
    const initialOwnerBalance = await token.balanceOf(owner.address);

    await token.transfer(addr1.address, amount);

    const updatedOwnerBalance = await token.balanceOf(owner.address);
    expect(updatedOwnerBalance).to.equal(initialOwnerBalance - amount);
  });

  it("9. Should increase receiver balance correctly after transfer", async function () {
    const amount = ethers.parseUnits("750", DECIMALS);
    const initialReceiverBalance = await token.balanceOf(addr1.address);

    await token.transfer(addr1.address, amount);

    const updatedReceiverBalance = await token.balanceOf(addr1.address);
    expect(updatedReceiverBalance).to.equal(initialReceiverBalance + amount);
  });

  it("10. Should emit the standard Transfer event on transfer", async function () {
    const amount = ethers.parseUnits("100", DECIMALS);

    await expect(token.transfer(addr1.address, amount))
      .to.emit(token, "Transfer")
      .withArgs(owner.address, addr1.address, amount);
  });

  it("11. Should reject transfers exceeding the sender's available balance", async function () {
    const addr1Balance = await token.balanceOf(addr1.address);
    const excessiveAmount = ethers.parseUnits("10", DECIMALS);

    await expect(
      token.connect(addr1).transfer(addr2.address, excessiveAmount)
    )
      .to.be.revertedWithCustomError(token, "ERC20InsufficientBalance")
      .withArgs(addr1.address, addr1Balance, excessiveAmount);
  });

  it("12. Should reject transfers to the zero address", async function () {
    const amount = ethers.parseUnits("50", DECIMALS);

    await expect(token.transfer(ethers.ZeroAddress, amount))
      .to.be.revertedWithCustomError(token, "ERC20InvalidReceiver")
      .withArgs(ethers.ZeroAddress);
  });

  it("13. Should allow zero-value transfers per ERC-20 standard behavior", async function () {
    const ownerBalanceBefore = await token.balanceOf(owner.address);
    const addr1BalanceBefore = await token.balanceOf(addr1.address);

    await expect(token.transfer(addr1.address, 0n))
      .to.emit(token, "Transfer")
      .withArgs(owner.address, addr1.address, 0n);

    expect(await token.balanceOf(owner.address)).to.equal(ownerBalanceBefore);
    expect(await token.balanceOf(addr1.address)).to.equal(addr1BalanceBefore);
  });

  it("14. approve() should set spender allowance and emit Approval event", async function () {
    const allowanceAmount = ethers.parseUnits("300", DECIMALS);

    await expect(token.approve(addr1.address, allowanceAmount))
      .to.emit(token, "Approval")
      .withArgs(owner.address, addr1.address, allowanceAmount);
  });

  it("15. allowance() should return the approved amount accurately", async function () {
    const allowanceAmount = ethers.parseUnits("450", DECIMALS);
    await token.approve(addr1.address, allowanceAmount);

    expect(await token.allowance(owner.address, addr1.address)).to.equal(
      allowanceAmount
    );
  });

  it("16. transferFrom() should transfer tokens and reduce allowance when sufficient", async function () {
    const allowanceAmount = ethers.parseUnits("500", DECIMALS);
    const transferAmount = ethers.parseUnits("200", DECIMALS);

    await token.approve(addr1.address, allowanceAmount);

    await expect(
      token.connect(addr1).transferFrom(owner.address, addr2.address, transferAmount)
    )
      .to.emit(token, "Transfer")
      .withArgs(owner.address, addr2.address, transferAmount);

    expect(await token.balanceOf(addr2.address)).to.equal(transferAmount);
    expect(await token.allowance(owner.address, addr1.address)).to.equal(
      allowanceAmount - transferAmount
    );
  });

  it("17. transferFrom() should fail when allowance is insufficient", async function () {
    const allowanceAmount = ethers.parseUnits("100", DECIMALS);
    const transferAmount = ethers.parseUnits("150", DECIMALS);

    await token.approve(addr1.address, allowanceAmount);

    await expect(
      token.connect(addr1).transferFrom(owner.address, addr2.address, transferAmount)
    )
      .to.be.revertedWithCustomError(token, "ERC20InsufficientAllowance")
      .withArgs(addr1.address, allowanceAmount, transferAmount);
  });
});

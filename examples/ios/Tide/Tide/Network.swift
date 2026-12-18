import Foundation

enum TideError: String, LocalizedError {
    case offline = "Couldn’t reach Robinhood Chain. Check your connection and retry."
    case limit = "The public node is busy. Try again in a moment."
    case wrongChain = "The node is on another network. No balances loaded."
    case invalid = "Enter a public address or a Robinhood Chain explorer link."
    case link = "This link doesn’t point to a Tide receipt."
    case missing = "No receipt yet. Check the hash or try again later."
    case bad = "This response could not be verified."
    case reverted = "This transaction reverted."
    case unsupported = "No MOBYLAH transfer in this receipt."
    case multiple = "This transaction has several MOBYLAH transfers. Check it in the explorer."
    var errorDescription: String? { rawValue }
}

enum RH {
    static let token = "0xeb21d3e922f1b72f33b3a9a591d3df6696dca6e8"
    static let sample = "0xc8e1d14c2c0452708fb1ace4be996d89c373113f282fb4e48f0ef6e725988056"
    static let transfer = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef"
    static let endpoint = URL(string: "https://rpc.mainnet.chain.robinhood.com")!
    static func valid(_ text: String, _ digits: Int) -> Bool {
        text.utf8.count == digits + 2 && text.hasPrefix("0x") && text.utf8.dropFirst(2).allSatisfy {
            (48...57).contains($0) || (65...70).contains($0) || (97...102).contains($0)
        }
    }
    static func short(_ text: String) -> String { String(text.prefix(8)) + "…" + String(text.suffix(6)) }
    static func lookupHash(_ input: String) -> String? {
        // A bare private key and a transaction hash have the same length.
        // Never forward a bare 32-byte value from the input field.
        for prefix in ["https://robinhoodchain.blockscout.com/tx/","https://robin.etherscan.io/tx/"] where input.hasPrefix(prefix) {
            let hash = String(input.dropFirst(prefix.count))
            return valid(hash,64) ? hash : nil
        }
        return nil
    }
    static func route(_ url: URL) throws -> String {
        let tx = String(url.path.dropFirst()).lowercased()
        guard valid(tx, 64), url.absoluteString.lowercased() == "mobylah-tide://receipt/" + tx else { throw TideError.link }
        return tx
    }
    static func integer(_ hex: String) throws -> UInt64 {
        guard hex.count > 2, valid(hex,hex.utf8.count-2), let n = UInt64(hex.dropFirst(2),radix:16) else { throw TideError.bad }
        return n
    }
    // Convert a complete uint256 without floating point or platform-sized truncation.
    static func exact(_ hex: String, decimals: Int) throws -> String {
        guard (3...66).contains(hex.utf8.count), valid(hex,hex.utf8.count-2), (0...36).contains(decimals) else { throw TideError.bad }
        var digits = [0]
        for c in hex.dropFirst(2) {
            guard var carry = c.hexDigitValue else { throw TideError.bad }
            for j in digits.indices {
                carry += digits[j]*16
                digits[j] = carry % 10
                carry /= 10
            }
            while carry > 0 { digits.append(carry%10); carry /= 10 }
        }
        while digits.count <= decimals { digits.append(0) }
        let text = digits.reversed().map(String.init).joined()
        var fraction = String(text.suffix(decimals))
        while fraction.last == "0" { fraction.removeLast() }
        return String(text.dropLast(decimals)) + (fraction.isEmpty ? "" : "." + fraction)
    }
    static func compact(_ value: String, places: Int = 5) -> String {
        let parts = value.split(separator:".")
        var a = ""
        for (n,ch) in (parts.first ?? "").reversed().enumerated() {
            if n > 0 && n % 3 == 0 { a.insert(",", at:a.startIndex) }
            a.insert(ch,at:a.startIndex)
        }
        if parts.count < 2 { return a }
        var b = String(parts[1].prefix(places))
        while b.last == "0" { b.removeLast() }
        if b.isEmpty && a == "0" { return "<0." + String(repeating:"0",count:places-1) + "1" }
        return a + (b.isEmpty ? "" : "."+b)
    }
}

struct Balance: Codable, Equatable, Sendable {
    let address: String
    let block: UInt64
    let eth, mobylah: String
    let time: Date
}

struct Receipt: Equatable, Sendable {
    let tx, sender, receiver, quantity: String
    let block: UInt64
    struct Event: Decodable, Sendable {
        let address,data: String
        let topics: [String]
        let removed: Bool?
    }
    struct Raw: Decodable, Sendable {
        let transactionHash, status, blockNumber: String
        let logs: [Event]
    }
    init(_ raw: Raw, hash: String, decimals: Int) throws {
        guard RH.valid(hash,64), raw.transactionHash.lowercased() == hash else { throw TideError.bad }
        guard raw.status == "0x1" else { throw TideError.reverted }
        let matches = raw.logs.filter { $0.address.lowercased() == RH.token && $0.topics.first?.lowercased() == RH.transfer && $0.removed != true }
        guard let event = matches.first else { throw TideError.unsupported }
        guard matches.count == 1 else { throw TideError.multiple }
        guard event.topics.count == 3, RH.valid(event.data,64) else { throw TideError.bad }
        func address(_ topic: String) throws -> String {
            guard RH.valid(topic,64),topic.hasPrefix("0x"+String(repeating:"0",count:24)) else { throw TideError.bad }
            return "0x"+topic.suffix(40).lowercased()
        }
        sender = try address(event.topics[1])
        receiver = try address(event.topics[2])
        quantity = try RH.exact(event.data,decimals:decimals)
        tx = hash
        block = try RH.integer(raw.blockNumber)
    }
}

private final class NoRedirect: NSObject, URLSessionTaskDelegate, @unchecked Sendable {
    func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse,
                    newRequest request: URLRequest, completionHandler: @escaping @Sendable (URLRequest?) -> Void) {
        completionHandler(nil)
    }
}
enum Chain {
    private struct Answer<T: Decodable>: Decodable {
        let id: Int
        let result: T?
        let error: Fault?
        struct Fault: Decodable { let code: Int }
    }
    private static let session = URLSession(configuration:.ephemeral,delegate:NoRedirect(),delegateQueue:nil)
    private static func call<T: Decodable>(_ method: String, _ params: [Any], id: Int) async throws -> T {
        var req = URLRequest(url:RH.endpoint,cachePolicy:.reloadIgnoringLocalCacheData,timeoutInterval:12)
        req.httpMethod = "POST"
        req.setValue("application/json",forHTTPHeaderField:"Content-Type")
        req.httpBody = try JSONSerialization.data(withJSONObject:["jsonrpc":"2.0","id":id,"method":method,"params":params])
        let (data,response) = try await session.data(for:req)
        guard let http = response as? HTTPURLResponse else { throw TideError.bad }
        if http.statusCode == 429 { throw TideError.limit }
        guard http.statusCode == 200, data.count < 2_000_000 else { throw TideError.offline }
        let j = try JSONDecoder().decode(Answer<T>.self,from:data)
        guard j.id == id, j.error == nil else { throw TideError.bad }
        guard let result = j.result else { throw method == "eth_getTransactionReceipt" ? TideError.missing : TideError.bad }
        return result
    }
    private static func network() async throws -> Int {
        let chain:String = try await call("eth_chainId",[],id:1)
        guard try RH.integer(chain) == 4663 else { throw TideError.wrongChain }
        let d:String = try await call("eth_call",[["to":RH.token,"data":"0x313ce567"],"latest"],id:2)
        guard try RH.integer(d) == 18 else { throw TideError.bad }
        return 18
    }
    static func read(_ address: String) async throws -> Balance {
        guard RH.valid(address,40) else { throw TideError.invalid }
        let decimals = try await network()
        let head:String = try await call("eth_blockNumber",[],id:3)
        let block = try RH.integer(head)
        let query = "0x70a08231" + String(repeating:"0",count:24) + address.dropFirst(2)
        let eth:String = try await call("eth_getBalance",[address,head],id:4)
        let result:String = try await call("eth_call",[["to":RH.token,"data":query],head],id:5)
        guard RH.valid(result,64) else { throw TideError.bad }
        return try Balance(address:address,block:block,eth:RH.exact(eth,decimals:18),
                           mobylah:RH.exact(result,decimals:decimals),time:Date())
    }
    static func receipt(_ hash: String) async throws -> Receipt {
        guard RH.valid(hash,64) else { throw TideError.invalid }
        let decimals = try await network()
        let raw:Receipt.Raw = try await call("eth_getTransactionReceipt",[hash],id:6)
        return try Receipt(raw,hash:hash,decimals:decimals)
    }
}

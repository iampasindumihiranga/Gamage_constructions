package com.goodsrental.service;

import com.goodsrental.exception.ResourceNotFoundException;
import com.goodsrental.model.Customer;
import com.goodsrental.repository.CustomerRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class CustomerService {

    private static final Logger log = LoggerFactory.getLogger(CustomerService.class);

    private final CustomerRepository customerRepository;
    private final Map<String, Customer> cache = new ConcurrentHashMap<>();

    public CustomerService(CustomerRepository customerRepository) {
        this.customerRepository = customerRepository;
    }

    public List<Customer> getAllCustomers() {
        try {
            List<Customer> list = customerRepository.findAll();
            for (Customer c : list) {
                if (c.getCustomerCode() != null) {
                    cache.put(c.getCustomerCode(), c);
                }
            }
            return list;
        } catch (Exception ex) {
            log.warn("Database unavailable for getAllCustomers, using active cache: {}", ex.getMessage());
            return new ArrayList<>(cache.values());
        }
    }

    public Customer getCustomerByIdOrCode(String idOrCode) {
        try {
            Optional<Customer> byId = customerRepository.findById(idOrCode);
            if (byId.isPresent()) {
                return byId.get();
            }
            Optional<Customer> byCode = customerRepository.findByCustomerCode(idOrCode);
            if (byCode.isPresent()) {
                return byCode.get();
            }
        } catch (Exception ex) {
            log.warn("Database lookup failed for '{}', falling back to cache: {}", idOrCode, ex.getMessage());
        }

        for (Customer c : cache.values()) {
            if (idOrCode.equals(c.getId()) || idOrCode.equalsIgnoreCase(c.getCustomerCode())) {
                return c;
            }
        }
        throw new ResourceNotFoundException("Customer not found with identifier: " + idOrCode);
    }

    public Customer createCustomer(Customer customer) {
        if (customer.getCustomerCode() == null || customer.getCustomerCode().trim().isEmpty()) {
            customer.setCustomerCode(generateNextCustomerCode());
        }
        if (customer.getStatus() == null || customer.getStatus().trim().isEmpty()) {
            customer.setStatus("ACTIVE");
        }
        if (customer.getId() == null || customer.getId().trim().isEmpty()) {
            customer.setId("cust-" + System.currentTimeMillis());
        }
        if (customer.getCreatedAt() == null) {
            customer.setCreatedAt(LocalDateTime.now());
        }
        customer.setUpdatedAt(LocalDateTime.now());

        cache.put(customer.getCustomerCode(), customer);

        try {
            Customer saved = customerRepository.save(customer);
            cache.put(saved.getCustomerCode(), saved);
            return saved;
        } catch (Exception ex) {
            log.warn("Database unavailable during createCustomer, saved in memory: {}", ex.getMessage());
            return customer;
        }
    }

    public Customer updateCustomer(String idOrCode, Customer updatedFields) {
        Customer existing = getCustomerByIdOrCode(idOrCode);

        if (updatedFields.getFirstName() != null) existing.setFirstName(updatedFields.getFirstName());
        if (updatedFields.getLastName() != null) existing.setLastName(updatedFields.getLastName());
        if (updatedFields.getBusinessName() != null) existing.setBusinessName(updatedFields.getBusinessName());
        if (updatedFields.getCustomerType() != null) existing.setCustomerType(updatedFields.getCustomerType());
        if (updatedFields.getNicOrBrn() != null) existing.setNicOrBrn(updatedFields.getNicOrBrn());
        if (updatedFields.getPhonePrimary() != null) existing.setPhonePrimary(updatedFields.getPhonePrimary());
        if (updatedFields.getPhoneSecondary() != null) existing.setPhoneSecondary(updatedFields.getPhoneSecondary());
        if (updatedFields.getEmail() != null) existing.setEmail(updatedFields.getEmail());
        if (updatedFields.getAddressLine1() != null) existing.setAddressLine1(updatedFields.getAddressLine1());
        if (updatedFields.getAddressLine2() != null) existing.setAddressLine2(updatedFields.getAddressLine2());
        if (updatedFields.getCity() != null) existing.setCity(updatedFields.getCity());
        if (updatedFields.getDistrict() != null) existing.setDistrict(updatedFields.getDistrict());
        if (updatedFields.getPostalCode() != null) existing.setPostalCode(updatedFields.getPostalCode());
        if (updatedFields.getStatus() != null) existing.setStatus(updatedFields.getStatus());
        if (updatedFields.getNotes() != null) existing.setNotes(updatedFields.getNotes());

        existing.setUpdatedAt(LocalDateTime.now());
        cache.put(existing.getCustomerCode(), existing);

        try {
            return customerRepository.save(existing);
        } catch (Exception ex) {
            log.warn("Database unavailable during updateCustomer: {}", ex.getMessage());
            return existing;
        }
    }

    public void deactivateCustomer(String idOrCode) {
        Customer existing = getCustomerByIdOrCode(idOrCode);
        existing.setStatus("INACTIVE");
        existing.setUpdatedAt(LocalDateTime.now());
        cache.put(existing.getCustomerCode(), existing);

        try {
            customerRepository.save(existing);
        } catch (Exception ex) {
            log.warn("Database unavailable during deactivateCustomer: {}", ex.getMessage());
        }
    }

    public void deleteCustomer(String idOrCode) {
        try {
            Customer existing = getCustomerByIdOrCode(idOrCode);
            cache.remove(existing.getCustomerCode());
            customerRepository.delete(existing);
        } catch (Exception ex) {
            cache.remove(idOrCode);
            log.warn("Database unavailable during deleteCustomer: {}", ex.getMessage());
        }
    }

    public synchronized String generateNextCustomerCode() {
        int maxCode = 1000;
        List<Customer> all = getAllCustomers();
        for (Customer c : all) {
            if (c.getCustomerCode() != null && c.getCustomerCode().startsWith("CUST-")) {
                try {
                    int num = Integer.parseInt(c.getCustomerCode().substring(5));
                    if (num > maxCode) {
                        maxCode = num;
                    }
                } catch (NumberFormatException ignored) {
                }
            }
        }
        return "CUST-" + (maxCode + 1);
    }
}
